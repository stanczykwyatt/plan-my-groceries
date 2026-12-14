// Everything that depends on where you live and how you get groceries. All of it is worked out on
// this device: a ZIP code is never sent anywhere.

// First three digits of a ZIP code, as [from, to, state].
const ZIPS = `005-005 NY,010-027 MA,028-029 RI,030-038 NH,039-049 ME,050-054 VT,055-055 MA,056-059 VT,060-069 CT,070-089 NJ,
100-149 NY,150-196 PA,197-199 DE,200-200 DC,201-201 VA,202-205 DC,206-219 MD,220-246 VA,247-268 WV,270-289 NC,290-299 SC,300-319 GA,
320-349 FL,350-369 AL,370-385 TN,386-397 MS,398-399 GA,400-427 KY,430-459 OH,460-479 IN,480-499 MI,500-528 IA,530-549 WI,550-567 MN,
570-577 SD,580-588 ND,590-599 MT,600-629 IL,630-658 MO,660-679 KS,680-693 NE,700-714 LA,716-729 AR,730-732 OK,733-733 TX,734-749 OK,
750-799 TX,800-816 CO,820-831 WY,832-838 ID,840-847 UT,850-865 AZ,870-884 NM,885-885 TX,889-898 NV,900-961 CA,967-968 HI,970-979 OR,
980-994 WA,995-999 AK`.replace(/\n/g, '').split(',').map(x => { const [r, state] = x.split(' '), [from, to] = r.split('-').map(Number); return { from, to, state }; });

export function stateOf(zip) {
  if (!/^\d{5}$/.test(zip || '')) return null;
  const n = Number(zip.slice(0, 3));
  return ZIPS.find(z => n >= z.from && n <= z.to)?.state ?? null;
}

// The regions USDA uses in its weekly survey of grocery ads.
const REGIONS = {
  northeast: 'CT DE MA MD ME NH NJ NY PA RI VT DC', southeast: 'AL FL GA MS NC SC TN VA WV', midwest: 'IA IL IN KY MI MN ND NE OH SD WI',
  'south central': 'AR CO KS LA MO NM OK TX', southwest: 'AZ CA NV UT', northwest: 'ID MT OR WA WY',
};
export const regionOf = zip => Object.keys(REGIONS).find(r => REGIONS[r].split(' ').includes(stateOf(zip))) ?? null;

// Where the regional chains operate, roughly. National chains are always offered.
const CHAINS = {
  cub: 'MN IL', hyvee: 'IA IL IN KS MN MO NE SD WI', meijer: 'IL IN KY MI OH WI', heb: 'TX', publix: 'AL FL GA KY NC SC TN VA',
  kroger: 'AK AL AR AZ CA CO DC DE GA ID IL IN KS KY LA MD MI MO MS MT NC NE NM NV OH OR SC TN TX UT VA WA WI WV WY',
  safeway: 'AK AR AZ CA CO DC DE HI ID LA MD MT ND NE NM NV OR SD TX UT VA WA WY',
  aldi: 'AL AR AZ CA CT DC DE FL GA IA IL IN KS KY LA MA MD MI MN MO MS NC ND NE NH NJ NY OH OK PA RI SC SD TN TX VA VT WI WV',
};
const NATIONAL = ['walmart', 'target', 'samsclub', 'costco', 'traderjoes', 'wholefoods'];
export function storesIn(zip) {
  const state = stateOf(zip);
  if (!state) return [];
  return [...Object.keys(CHAINS).filter(c => CHAINS[c].split(' ').includes(state)), ...NATIONAL];
}

export const MEMBERSHIPS = [
  ['walmartplus', 'Walmart+'], ['circle360', 'Target Circle 360'], ['samsplus', "Sam's Club Plus"], ['sams', "Sam's Club"],
  ['costco', 'Costco'], ['instacartplus', 'Instacart+'], ['prime', 'Amazon Prime'],
];

// Delivery terms read from the companies' own pages on December 14, 2026, except Walmart, whose
// page could not be read automatically. fee is null when the store only shows it at checkout.
const VIA_INSTACART = 'aldi cub publix safeway meijer'.split(' ');
export function deliveryFor(store, subtotal, member = []) {
  const has = id => member.includes(id);
  if (store === 'target') {
    if (!has('circle360')) return { fee: 9.99, note: 'Standard same day fee. Circle 360 members skip it on orders over $35.' };
    return subtotal > 35 ? { fee: 0, note: 'Free with Circle 360 on orders over $35.' } : { fee: null, note: 'Circle 360 is free only on orders over $35.' };
  }
  if (store === 'walmart') {
    if (!has('walmartplus')) return { fee: null, note: 'The fee depends on the time you pick. Walmart+ usually covers it on orders over $35.' };
    return subtotal >= 35 ? { fee: 0, note: 'Usually free with Walmart+ on orders over $35. Express costs extra.' } : { fee: null, note: 'Walmart+ usually needs a $35 order for free delivery.' };
  }
  if (store === 'samsclub') return has('samsplus') ? { fee: 0, note: 'Free delivery is a Plus benefit. Limits may apply.' } : { fee: null, note: "Needs a Sam's Club membership. Free delivery is a Plus benefit." };
  if (store === 'costco') return subtotal >= 35 ? { fee: 0, built: true, note: 'Delivered by Instacart. The fee is built into higher item prices.' } : { fee: null, note: 'Same day orders start at $35.' };
  if (store === 'wholefoods') return { fee: null, note: has('prime') ? 'Delivered by Amazon. Your Prime terms show at checkout.' : 'Delivered by Amazon, and cheaper with Prime.' };
  if (store === 'traderjoes') return { fee: null, none: true, note: "Trader Joe's doesn't deliver. You'll need to shop in store." };
  if (VIA_INSTACART.includes(store)) return has('instacartplus') ? { fee: 0, note: 'No delivery fee with Instacart+ over $10. Service fees and tip are extra.' } : { fee: null, note: 'Usually through Instacart. Fees show at checkout.' };
  return { fee: null, note: 'Fees show at checkout.' };
}

/** Every delivery choice worth showing for this cart, the ones you already pay for first. */
export function deliveryChoices(subtotal, member, skip) {
  return [['walmart', 'Walmart'], ['target', 'Target'], ['samsclub', "Sam's Club"], ['costco', 'Costco']].filter(x => x[0] !== skip)
    .map(([id, name]) => ({ id, name, ...deliveryFor(id, subtotal, member) }))
    .sort((a, b) => (a.built ? 49 : a.fee ?? 50) - (b.built ? 49 : b.fee ?? 50));
}

const SEARCH = {
  walmart: 'https://www.walmart.com/search?q=', target: 'https://www.target.com/s?searchTerm=', samsclub: 'https://www.samsclub.com/s/',
  kroger: 'https://www.kroger.com/search?query=', hyvee: 'https://www.hy-vee.com/aisles-online/search?search=', cub: 'https://www.cub.com/store/cub/s?k=',
  safeway: 'https://www.safeway.com/shop/search-results.html?q=', publix: 'https://www.publix.com/search?searchTerm=',
  wholefoods: 'https://www.wholefoodsmarket.com/grocery/search?k=', heb: 'https://www.heb.com/search?q=',
};
/** A link that looks an item up at the store, or null where we don't have one that works. */
export const findLink = (store, item) => SEARCH[store] ? SEARCH[store] + encodeURIComponent(item) : null;
export const HOMES = { walmart: 'https://www.walmart.com', target: 'https://www.target.com', samsclub: 'https://www.samsclub.com', costco: 'https://sameday.costco.com' };
