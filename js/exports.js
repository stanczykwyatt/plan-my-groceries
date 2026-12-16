// Ways to take a plan into other apps without any server: a calendar file, a spreadsheet, and a link
// that hands one meal's nutrition to an Apple Shortcut, which can write it to Apple Health.
import { INGREDIENTS } from './ingredients.js';
import { perServing } from './nutrition.js';

// When meals happen. Dinner is ready at 7, so cooking starts earlier for longer recipes.
const TIMES = { b: [8, 0], l: [12, 0], d: [19, 0] };
const LABEL = { b: 'Breakfast', l: 'Lunch', d: 'Dinner' };

const pad = n => String(n).padStart(2, '0');
const stamp = (iso, h, m) => `${iso.replaceAll('-', '')}T${pad(h)}${pad(m)}00`;
// Calendar text needs commas, semicolons and backslashes escaped, and real line breaks as \n.
const esc = t => String(t).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
// Lines longer than 75 bytes are folded with a space at the start of the next line.
function fold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts = [];
  let start = 0;
  while (start < bytes.length) {
    let end = Math.min(start + (start ? 74 : 75), bytes.length);
    // Never cut a character in half.
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
    parts.push(new TextDecoder().decode(bytes.slice(start, end)));
    start = end;
  }
  return parts.join('\r\n ');
}

function shift(iso, h, m, minutes) {
  const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), h, m) - minutes * 60000);
  return [d.toISOString().slice(0, 10), d.getUTCHours(), d.getUTCMinutes()];
}

/**
 * A calendar file for a plan. meals: [{ date, meal, name, mins, leftover, steps, items, note, nutrition }].
 * shop: { date, store, list }. Times are "floating", so they stay at 7 pm wherever the phone is.
 */
export function calendar({ meals, shop }, now = new Date()) {
  const made = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Plan My Groceries//Meal plan//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Meal plan'];
  const event = (uid, start, end, summary, description) => lines.push('BEGIN:VEVENT', `UID:${uid}@plan-my-groceries`, `DTSTAMP:${made}`,
    `DTSTART:${start}`, `DTEND:${end}`, fold(`SUMMARY:${esc(summary)}`), fold(`DESCRIPTION:${esc(description)}`), 'END:VEVENT');
  if (shop) event(`shop-${shop.date}-${made}`, stamp(shop.date, 10, 0), stamp(shop.date, 11, 0), `Grocery run: ${shop.store}`, shop.list);
  meals.forEach((m, i) => {
    const [h, min] = TIMES[m.meal];
    const cook = m.leftover ? 10 : Math.min(m.mins > 120 ? 15 : m.mins, 120);
    const [day, sh, sm] = shift(m.date, h, min, cook);
    const [kcal, protein] = m.nutrition;
    const body = [m.note, `About ${kcal} calories and ${protein} g protein a serving.`, m.items.length ? 'Ingredients:\n' + m.items.join('\n') : '', m.steps.map((s, k) => `${k + 1}. ${s}`).join('\n')].filter(Boolean).join('\n\n');
    event(`${m.date}-${m.meal}-${i}-${made}`, stamp(day, sh, sm), stamp(m.date, h, min),
      m.leftover ? `${LABEL[m.meal]}: ${m.name}` : `${m.mins > 120 ? 'Start the slow cooker' : `Cook ${LABEL[m.meal].toLowerCase()}`}: ${m.name}`, body);
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

const cell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
/** One row per meal, per person. */
export function spreadsheet(meals) {
  const rows = [['Date', 'Meal', 'Food', 'Calories', 'Protein (g)', 'Carbs (g)', 'Fat (g)']];
  for (const m of meals) rows.push([m.date, LABEL[m.meal], m.name, ...m.nutrition]);
  return rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export const SHORTCUT = 'Log Meal to Health';
/** Opens the Shortcuts app and hands it "calories|protein|carbs|fat|name". iPhone, iPad and Mac only. */
export function healthLink(name, [kcal, protein, carbs, fat]) {
  const text = [kcal, protein, carbs, fat, name.replace(/\|/g, ' ')].join('|');
  return `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}&input=text&text=${encodeURIComponent(text)}`;
}

/** Hand a text file to the browser as a download. */
export function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const nutritionOf = perServing;
export const itemName = id => INGREDIENTS[id].name;
