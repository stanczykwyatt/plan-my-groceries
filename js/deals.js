// This week's advertised grocery prices by region, from USDA's survey of store ads.
import { INGREDIENTS } from './ingredients.js';
import { regionOf } from './places.js';

let sheet = null;
export async function loadDeals() {
  try {
    const res = await fetch('data/deals.json');
    if (res.ok) sheet = await res.json();
  } catch { /* offline with nothing saved: the app works without deals */ }
  return sheet;
}
export const useSheet = s => { sheet = s; };

/** Real savings near a ZIP code, best first. Empty when the reports are out of date. */
export function dealsNear(zip, today) {
  const region = regionOf(zip), prices = sheet?.regions?.[region];
  if (!prices || sheet.to < today) return [];
  return Object.entries(prices).filter(([id]) => INGREDIENTS[id])
    .map(([id, [price, ads]]) => ({ id, price, ads, usual: INGREDIENTS[id].price, off: 1 - price / INGREDIENTS[id].price }))
    .filter(d => d.off >= 0.12)
    .sort((a, b) => b.off * Math.sqrt(b.usual) - a.off * Math.sqrt(a.usual)).slice(0, 10);
}
export const dealsEnd = () => sheet?.to ?? '';
