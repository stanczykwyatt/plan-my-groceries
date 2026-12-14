"""Build data/deals.json from USDA's weekly survey of supermarket ads.

USDA Market News reads the circulars of about 25,000 US grocery stores every week and publishes
average advertised prices by region. The reports are public domain. No store website is touched.

Run: pip install pypdf==6.21.4 && python scripts/update_deals.py
"""
import io
import json
import pathlib
import re
import sys
import urllib.request
from datetime import datetime

from pypdf import PdfReader

OUT = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'deals.json'
BASE = 'https://www.ams.usda.gov/mnreports/'
REGIONS = ['northeast', 'southeast', 'midwest', 'south central', 'southwest', 'northwest']

# Our ingredient: (report, item pattern, price unit, multiply by to get our package, low, high).
# Low and high are believable prices for our package. Anything outside is thrown away.
PLAIN = r'(Conventional|Antibiotic Free)'
MEAT = {
    'chickenbreast': ('ams_2756', r'Breast, Boneless/Skinless, (Regular|Value)', 'per lb', 1.2, 8),
    'chickenthigh': ('ams_2756', r'Thighs, Boneless/Skinless, (Regular|Value)', 'per lb', 1.2, 8),
    'groundbeef': ('ams_3228', r'Ground Beef (70-79|80-89)%, (1-2|2-4) Lbs', 'per lb', 2.5, 11),
    'porkchop': ('ams_2868', r'(Assorted|CC Loin|Rib|Sirloin|Loin|Center Cut).*Chops.*', 'per lb', 1.2, 8),
    'sausage': ('ams_2868', r'Italian Sausage, .*', 'per lb', 1.8, 9),
    'bacon': ('ams_2868', r'Sliced Bacon, (< 1 Lb|1-2 Lbs)', 'per lb', 2, 9),
    'egg': ('ams_2757', r'Large White, 12', 'per carton', 0.8, 6),
}
# Our ingredient: (commodity, variety pattern, {unit: multiply by}, low, high).
PRODUCE = {
    'avocado': ('Avocados', r'Hass.*', {'each': 1}, 0.4, 2.5),
    'banana': ('Bananas', r'', {'per lb': 0.4}, 0.1, 0.5),
    'apple': ('Apples', r'(Gala|Fuji|Red Delicious|Granny Smith).*', {'per lb': 0.45, '3 lb bag': 0.15}, 0.3, 1.6),
    'lemon': ('Lemons', r'', {'each': 1}, 0.25, 1.3),
    'lime': ('Limes', r'', {'each': 1}, 0.15, 1),
    'onion': ('Onions, Dry', r'YELLOW', {'per lb': 0.5, '3 lb bag': 0.167, '2 lb bag': 0.25}, 0.2, 1.4),
    'potato': ('Potatoes', r'RUSSET', {'5 lb bag': 1}, 1.2, 7.5),
    'sweetpotato': ('Sweet Potatoes', r'.*', {'per lb': 0.6, '3 lb bag': 0.2}, 0.25, 1.8),
    'broccoli': ('Broccoli', r'CROWN CUT', {'per lb': 0.7}, 0.5, 2.8),
    'cabbage': ('Cabbage', r'ROUND.*', {'per lb': 2.2}, 0.8, 4.5),
    'carrot': ('Carrots', r'', {'2 lb bag': 0.5, 'per lb': 1}, 0.4, 2.2),
    'cilantro': ('Cilantro', r'.*', {'per bunch': 1}, 0.3, 1.8),
    'cucumber': ('Cucumbers', r'', {'each': 1}, 0.3, 1.6),
    'greenonion': ('Onions, Green', r'.*', {'per bunch': 1}, 0.4, 2),
    'mushroom': ('Mushrooms', r'(WHITE|CREMINI)', {'8 oz package': 1}, 0.8, 4),
    'pepper': ('Peppers (Bell', r'GREEN', {'each': 1}, 0.4, 2.2),
    'romaine': ('Lettuce', r'Romaine.*', {'3 count': 1 / 3, 'each': 1}, 0.6, 4),
    'tomato': ('Tomatoes', r'VINE RIPES', {'per lb': 0.38}, 0.3, 1.6),
    'zucchini': ('Squash', r'Zucchini', {'per lb': 0.45}, 0.3, 1.6),
}
MIN_ADS = 100


def fetch(name):
    request = urllib.request.Request(f'{BASE}{name}.pdf', headers={'User-Agent': 'grocery-deals-updater/1.0'})
    data = urllib.request.urlopen(request, timeout=90).read()
    pages = [p.extract_text(extraction_mode='layout') for p in PdfReader(io.BytesIO(data)).pages]
    dates = re.search(r'period of\s+(\d+/\d+/\d{4})\s+to\s+(\d+/\d+/\d{4})', re.sub(r'\s+', ' ', pages[0]))
    if not dates:
        raise SystemExit(f'{name}: no dates found, the report layout may have changed')
    return pages, dates.groups()


def average(rows):
    """Average price weighted by how many stores advertised it."""
    ads = sum(n for n, _ in rows)
    return (sum(n * p for n, p in rows) / ads, ads) if ads else (0, 0)


def meat_rows(pages):
    """Yield (region, unit, item, kind, stores, price). Long item names continue on the next line."""
    region, unit, held = None, '', None
    for line in '\n'.join(pages).split('\n'):
        title = re.match(r'\s*([A-Z ]+?) (?:REGION )?\([A-Z]{2}[,)]', line)
        if title:
            if held:
                yield held
            held, region = None, title[1].strip().lower().removesuffix(' region')
            continue
        row = re.match(r'(.*\S)\s{2,}([\d,]+)\s+[\d.]+ - [\d.]+\s+([\d.]+)\s*$', line)
        # What is left reads: section, quality and unit (first row of a group only), item, kind, condition.
        parts = re.split(r'\s{2,}', row[1].strip()) if row else []
        if region and len(parts) >= 3:
            if held:
                yield held
            for part in parts[:-3]:
                if part.lower().startswith('per ') or part == 'Each':
                    unit = part.lower()
            held = (region, unit, parts[-3], parts[-2], int(row[2].replace(',', '')), float(row[3]))
        elif held:
            extra = re.match(r'\s{30,}((?:Regular|Value|1-2 Lbs|2-4 Lbs|10 Lbs or more)\b.*?)(?:\s{2,}.*)?$', line)
            if extra:
                held = (*held[:2], f'{held[2]} {extra[1].strip()}', *held[3:])
            elif not line.strip():
                yield held
                held = None
    if held:
        yield held


def produce_rows(pages):
    """Yield (region, commodity, variety, unit, ads, price) from tables with three regions side by side."""
    for page in pages:
        lines = page.split('\n')
        if 'ORGANIC' in page[:1200]:
            continue
        head = next((i for i, l in enumerate(lines) if len(re.findall(r'[A-Z][A-Z ]+ U\.S\.', l)) >= 2), None)
        if head is None:
            continue
        names = [m.strip().lower().removesuffix(' u.s.') for m in re.findall(r'[A-Z][A-Z ]+ U\.S\.', lines[head])]
        columns = next((l for l in lines[head + 1:head + 4] if 'Commodity' in l), '')
        starts = [m.start() for m in re.finditer(r'Price', columns)]
        if len(starts) != len(names):
            continue
        price = re.compile(r'(?<=\s\s)\d+\.\d\d(?: - \d+\.\d\d)?\s+(\d+)\s+(\d+\.\d\d)')
        for line in lines[head + 2:]:
            prices = list(price.finditer(line))
            parts = re.split(r'\s{2,}', line[:prices[0].start()].strip()) if prices else []
            if len(parts) not in (2, 3):
                continue
            commodity, variety, unit = parts if len(parts) == 3 else (parts[0], '', parts[1])
            for m in prices:
                column = max((i for i, s in enumerate(starts) if s - 8 <= m.start()), default=0)
                yield names[column], commodity, variety, unit, int(m[1]), float(m[2])


def main():
    found = {r: {} for r in REGIONS}
    ends, starts = [], []

    def keep(region, ingredient, rows, low, high):
        price, ads = average(rows)
        if region in found and ads >= MIN_ADS and low <= price <= high:
            found[region][ingredient] = [round(price, 2), ads]

    for report in sorted({v[0] for v in MEAT.values()}):
        pages, (start, end) = fetch(report)
        starts.append(start), ends.append(end)
        rows = list(meat_rows(pages))
        for ingredient, (source, item, unit, low, high) in MEAT.items():
            if source != report:
                continue
            for region in REGIONS:
                keep(region, ingredient, [(n, p) for r, u, i, kind, n, p in rows
                     if r == region and u == unit and re.fullmatch(item, i) and re.fullmatch(PLAIN, kind)], low, high)

    pages, (start, end) = fetch('fvwretail')
    starts.append(start), ends.append(end)
    rows = list(produce_rows(pages))
    for ingredient, (commodity, variety, units, low, high) in PRODUCE.items():
        for region in REGIONS:
            keep(region, ingredient, [(n, p * units[u]) for r, c, v, u, n, p in rows
                 if r == region and c == commodity and re.fullmatch(variety, v) and u in units], low, high)

    thin = [r for r in REGIONS if len(found[r]) < 8]
    if thin:
        raise SystemExit(f'Too few prices for {", ".join(thin)}. Keeping the old file.')
    iso = lambda d: datetime.strptime(d, '%m/%d/%Y').strftime('%Y-%m-%d')
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({
        'source': 'USDA Agricultural Marketing Service, weekly grocery store feature activity',
        'from': min(map(iso, starts)), 'to': min(map(iso, ends)), 'regions': found,
    }, indent=1) + '\n')
    for r in REGIONS:
        print(r, len(found[r]), ' '.join(f'{k}={v[0]}' for k, v in found[r].items()))


if __name__ == '__main__':
    sys.exit(main())
