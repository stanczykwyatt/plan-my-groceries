import { INGREDIENTS } from './ingredients.js';

const FRACTIONS = [[0, ''], [0.25, '¼'], [0.333, '⅓'], [0.5, '½'], [0.667, '⅔'], [0.75, '¾'], [1, '']];

export function amount(n) {
  if (n > 0 && n < 0.18) return n < 0.09 ? 'a little' : '⅛';
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n), rest = n - whole;
  const [v, sign] = FRACTIONS.reduce((a, b) => Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a);
  const w = whole + (v === 1 ? 1 : 0);
  return (w ? w : '') + (sign ? (w ? ' ' : '') + sign : '') || 'a little';
}

const PLURAL = { cup: 'cups', can: 'cans', clove: 'cloves', slice: 'slices' };

/** "1 ½ cups Frozen peas" style amount for a recipe line. */
export function quantity(id, n) {
  const { unit } = INGREDIENTS[id];
  // Nobody cracks half an egg.
  if (id === 'egg') return String(Math.max(1, Math.ceil(n - 0.1)));
  // Small cup amounts are easier to measure in spoons.
  if (unit === 'cup' && n < 0.2) return `${amount(Math.max(0.5, n * 16))} tbsp`;
  if (unit === 'tbsp' && n < 0.9) return `${amount(Math.max(0.25, n * 3))} tsp`;
  if (['ea', 'slice', 'clove'].includes(unit) && n >= 1.8) n = Math.round(n * 2) / 2;
  if (unit === 'clove' || unit === 'slice') n = Math.max(1, Math.round(n));
  const a = amount(n);
  if (a === 'a little') return a;
  if (unit === 'ea') return a;
  return `${a} ${!/^[1¼½¾⅓⅔⅛]$/.test(a) && PLURAL[unit] ? PLURAL[unit] : unit}`;
}

export const money = n => '$' + n.toFixed(2);

export function packLabel(item) {
  const { label } = INGREDIENTS[item.id];
  if (item.byWeight) return `${item.packs} lb at ${money(item.price)} per lb`;
  if (item.bulk > 1) {
    const big = label === 'each' ? `club pack of about ${item.bulk}` : `club pack, about ${item.bulk} × ${label}`;
    return item.packs === 1 ? big : `${item.packs} × ${big}`;
  }
  if (label === 'each') return item.packs === 1 ? '1' : `${item.packs} at ${money(item.price)} each`;
  return item.packs === 1 ? label : `${item.packs} × ${label}`;
}

export function dateOf(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
export function isoOf(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function nextDays(from = new Date()) {
  return Array.from({ length: 7 }, (_, i) => isoOf(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)));
}
export const dayName = (iso, style = 'long') => dateOf(iso).toLocaleDateString('en-US', { weekday: style });
export const dayLabel = iso => dateOf(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
export const duration = m => m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hr`;

/** Fill in the amounts written into a step as [[id:n]], for the number of people eating. */
export const fill = (text, people) => text.replace(/\[\[(\w+):([\d.]+)\]\]/g, (_, id, n) => {
  const much = Number(n) * people / 4;
  if (id === 'water') return much < 0.2 ? `${amount(much * 16)} tbsp water` : `${amount(much)} ${much > 1.1 ? 'cups' : 'cup'} water`;
  const name = INGREDIENTS[id].name.toLowerCase().replace('canned ', '');
  return quantity(id, much) === 'a little' ? `a little ${name}` : `${quantity(id, much)} ${name}`;
});
