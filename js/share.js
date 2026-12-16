// A plan fits inside a link, after the #, so it goes straight from one phone to another and never
// reaches a server. Whatever comes back is untrusted and gets checked field by field.
import { STORES, recipeById } from './planner.js';
import { BASICS, INGREDIENTS } from './ingredients.js';

const pack = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

export function toLink(plan, base) {
  const a = plan.answers;
  return `${base}#s=` + pack(JSON.stringify([1, a.store, a.people, a.basics, plan.have, plan.slots.map(s => [s.date, s.meal, s.recipe, s.from ?? -1]), a.deals || {}]));
}

/** A plan from a link's hash, or null if anything about it is off. */
export function fromHash(hash) {
  const m = hash.match(/^#s=([\w-]{10,12000})$/);
  if (!m) return null;
  try {
    const [v, store, people, basics, have, meals, deals] = JSON.parse(unpack(m[1]));
    const shop = STORES.find(s => s.id === store);
    if (v !== 1 || !shop || !Number.isInteger(people) || people < 1 || people > 12) return null;
    if (!Array.isArray(meals) || !meals.length || meals.length > 21) return null;
    const slots = meals.map(([date, meal, recipe, from]) => Number.isInteger(from) && from >= 0 && from < meals.length && meals[from][1] === 'd' && meals[from][2] === recipe && meal === 'l' ? { date, meal, recipe, from, leftover: true } : { date, meal, recipe });
    const realDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d + 'T00:00Z').toISOString().startsWith(d);
    if (!slots.every(s => realDate(s.date) && ['b', 'l', 'd'].includes(s.meal) && typeof s.recipe === 'string' && (recipeById(s.recipe)?.meals.includes(s.meal) || s.leftover))) return null;
    const days = [...new Set(slots.map(s => s.date))].sort();
    return {
      slots, checked: [],
      have: Object.fromEntries(Object.entries(have || {}).filter(([id, yes]) => Object.hasOwn(INGREDIENTS, id) && typeof yes === 'boolean')),
      answers: {
        store, storeName: store === 'other' ? 'your store' : shop.name, people, days,
        weekdays: days.map(d => new Date(d + 'T00:00Z').getUTCDay()), meals: ['b', 'l', 'd'].filter(x => slots.some(s => s.meal === x)),
        basics: BASICS.map(b => b.id).filter(id => basics.includes(id)), likes: [], avoid: [], fancy: 3, time: 0, lunch: 'fresh', goal: 'none', zip: '', method: 'store', member: [],
        deals: Object.fromEntries(Object.entries(deals || {}).filter(([id, n]) => Object.hasOwn(INGREDIENTS, id) && typeof n === 'number' && n > 0 && n < 100)),
        gear: ['stove', 'oven', 'microwave', 'airfryer', 'slowcooker', 'pan', 'pot', 'sheet'], budget: null,
      },
    };
  } catch { return null; }
}
