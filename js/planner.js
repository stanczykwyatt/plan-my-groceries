import { INGREDIENTS, BASICS } from './ingredients.js';
import { RECIPES } from './recipes.js';
import { GENERATED_IDS, generate } from './generator.js';

// How each store's overall price level compares with the national average. These are our own rough
// guesses, not data from the stores. Entering a receipt total replaces the guess with your real one.
export const STORES = [
  { id: 'aldi', name: 'Aldi', level: 0.88 },
  { id: 'walmart', name: 'Walmart', level: 0.92 },
  { id: 'target', name: 'Target', level: 1.0 },
  { id: 'kroger', name: 'Kroger', level: 1.0 },
  { id: 'traderjoes', name: "Trader Joe's", level: 1.0 },
  { id: 'meijer', name: 'Meijer', level: 0.98 },
  { id: 'heb', name: 'H‑E‑B', level: 0.95 },
  { id: 'hyvee', name: 'Hy‑Vee', level: 1.06 },
  { id: 'cub', name: 'Cub', level: 1.07 },
  { id: 'safeway', name: 'Safeway or Albertsons', level: 1.12 },
  { id: 'publix', name: 'Publix', level: 1.12 },
  { id: 'samsclub', name: "Sam's Club", level: 0.74, club: true },
  { id: 'costco', name: 'Costco', level: 0.76, club: true },
  { id: 'wholefoods', name: 'Whole Foods', level: 1.25 },
  { id: 'other', name: 'Somewhere else', level: 1.0 },
];

export const AVOIDS = [
  { id: 'vegetarian', label: 'All meat and fish', tags: ['beef', 'pork', 'chicken', 'fish', 'shellfish'] },
  { id: 'vegan', label: 'All animal products', tags: ['beef', 'pork', 'chicken', 'fish', 'shellfish', 'dairy', 'egg', 'honey'] },
  { id: 'beef', label: 'Beef', tags: ['beef'] },
  { id: 'pork', label: 'Pork', tags: ['pork'] },
  { id: 'chicken', label: 'Chicken', tags: ['chicken'] },
  { id: 'fish', label: 'Fish', tags: ['fish'] },
  { id: 'shellfish', label: 'Shrimp and shellfish', tags: ['shellfish'] },
  { id: 'dairy', label: 'Dairy', tags: ['dairy'] },
  { id: 'egg', label: 'Eggs', tags: ['egg'] },
  { id: 'gluten', label: 'Gluten', tags: ['gluten'] },
  { id: 'nuts', label: 'Nuts and peanuts', tags: ['nuts'] },
  { id: 'soy', label: 'Soy and tofu', tags: ['soy'] },
  { id: 'sesame', label: 'Sesame', tags: ['sesame'] },
  { id: 'beans', label: 'Beans', tags: ['beans'] },
  { id: 'mushroom', label: 'Mushrooms', tags: ['mushroom'] },
  { id: 'spicy', label: 'Very spicy food', tags: ['spicy'] },
];

const tagsOf = r => new Set([
  ...Object.keys(r.uses).flatMap(id => INGREDIENTS[id].tags), ...(r.spicy ? ['spicy'] : []),
]);
const BY_ID = new Map(RECIPES.map(r => [r.id, r]));
export const recipeById = id => BY_ID.get(id) || generate(id);
const TAGS = new Map();
export function recipeTags(id) {
  if (!TAGS.has(id)) TAGS.set(id, tagsOf(recipeById(id)));
  return TAGS.get(id);
}
let everything = null;
export const allRecipes = () => everything ||= [...RECIPES, ...GENERATED_IDS.map(generate)];

/** Every recipe, written or generated, that fits the answers. */
export function allowedRecipes(a) {
  const banned = new Set(a.avoid.flatMap(id => AVOIDS.find(x => x.id === id).tags));
  const gear = new Set(a.gear);
  return allRecipes().filter(r =>
    r.effort <= a.effort &&
    r.gear.some(set => set.every(g => gear.has(g))) &&
    ![...recipeTags(r.id)].some(t => banned.has(t)));
}

// Comparing thousands of recipes for every slot would be slow, so each plan draws a fresh, even
// mix: all the written recipes plus a few of each kind of generated one.
const PER_KIND = 10;
function sample(recipes, a, rand) {
  const count = {}, out = [];
  const pile = recipes.filter(r => !BY_ID.has(r.id)).map(r => [rand(), r]).sort((x, y) => x[0] - y[0]);
  for (const [, r] of pile) {
    const limit = PER_KIND * (a.likes.includes(r.style) ? 2 : 1), key = r.kind + r.style;
    if ((count[key] = (count[key] || 0) + 1) <= limit / (r.kind === 'bowl' || r.meals.length === 1 ? 3 : 1)) out.push(r);
  }
  return [...recipes.filter(r => BY_ID.has(r.id)), ...out];
}

export const ownedItems = a => new Set(BASICS.filter(b => a.basics.includes(b.id)).flatMap(b => b.items));

// Stores found by location but not on our list count as average until a receipt says otherwise.
const levelOf = (a, prefs) => prefs.levels?.[a.store] ?? STORES.find(s => s.id === a.store)?.level ?? 1;

// Warehouse clubs sell big packs at a lower unit price. These sizes are our rough guess by aisle.
const CLUB_SIZE = { Produce: 3, 'Meat and fish': 1, 'Deli and chilled': 2, 'Dairy and eggs': 2, Bread: 2, Pantry: 4, Frozen: 3 };
const CLUB_MEAT = 4; // pounds
export const isClub = store => !!STORES.find(s => s.id === store)?.club;
const sizeAt = (id, a) => isClub(a.store) ? CLUB_SIZE[INGREDIENTS[id].aisle] : 1;
const leastWeight = a => isClub(a.store) ? CLUB_MEAT : 0.5;

/** Shelf price of one package at the chosen store. Prices the shopper fixed come first, then deals they picked. */
export function priceOf(id, a, prefs = {}) {
  const fixed = prefs.prices?.[a.store]?.[id];
  if (fixed != null) return fixed;
  if (a.deals?.[id] != null && !isClub(a.store)) return a.deals[id];
  const level = levelOf(a, prefs) * sizeAt(id, a);
  return Math.round(INGREDIENTS[id].price * level * 100) / 100;
}

/** Turn chosen meals into packages to buy. `have` is a set of ingredient ids already at home. */
export function buildCart(recipeIds, a, prefs = {}, have = ownedItems(a)) {
  const need = {};
  for (const rid of recipeIds) {
    for (const [id, n] of Object.entries(recipeById(rid).uses)) need[id] = (need[id] || 0) + n * a.people / 4;
  }
  return cartFromNeed(need, a, prefs, have);
}

const isFresh = ing => ing.keeps > 0 && ing.keeps <= 14;

// A recipe that runs a twentieth of a package short is fine. Nobody buys a second bag for that.
const packsFor = (need, pack, byWeight, least) => byWeight
  ? Math.max(least, Math.ceil(need * 4 - 0.01) / 4)
  : Math.max(1, Math.ceil(need / pack - 0.05));

function cartFromNeed(need, a, prefs, have) {
  const items = [];
  let total = 0, waste = 0, freshSpend = 0;
  for (const id in need) {
    const ing = INGREDIENTS[id];
    const byWeight = ing.label === 'per lb';
    const bulk = sizeAt(id, a), pack = ing.pack * bulk, packs = packsFor(need[id], pack, byWeight, leastWeight(a));
    const price = priceOf(id, a, prefs), cost = packs * price, owned = have.has(id);
    const left = Math.max(0, packs * pack - need[id]), deal = a.deals?.[id] != null && price === a.deals[id];
    if (!owned) {
      total += cost;
      if (isFresh(ing)) { freshSpend += cost; waste += cost * left / (packs * pack); }
    }
    items.push({ id, need: need[id], packs, pack, bulk, deal, byWeight, price, cost, left, owned });
  }
  return { items, total, waste, freshUsed: freshSpend ? 1 - waste / freshSpend : 1 };
}

// Small seeded generator so the same answers can give a fresh plan each time but tests stay repeatable.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MEAT = ['beef', 'pork', 'chicken', 'fish', 'shellfish'];
const mainOf = r => [...MEAT, 'beans'].find(t => recipeTags(r.id).has(t)) || (r.uses.tofu ? 'tofu' : 'none');

// What the shopper said about past meals, spread to dishes that share a sauce, a kind or a protein.
const traits = r => [r.sauce && 's:' + r.sauce, r.kind && 'k:' + r.kind, 'm:' + mainOf(r), 'y:' + r.style].filter(Boolean);
export function tasteFor(tastes = {}) {
  const sum = {};
  for (const [id, v] of Object.entries(tastes)) {
    const r = recipeById(id);
    if (r) for (const t of traits(r)) sum[t] = (sum[t] || 0) + v;
  }
  const soft = n => n / (1 + Math.abs(n) / 2);
  return r => (tastes[r.id] === 1 ? 3 : 0) + traits(r).reduce((s, t) => s + soft(sum[t] || 0) * 1.3, 0);
}

function scorer(pool, a, prefs, recent, rand, have) {
  // Flat arrays keep this quick: a full week tries tens of thousands of combinations.
  const ids = Object.keys(INGREDIENTS), at = new Map(ids.map((id, i) => [id, i]));
  const info = ids.map(id => {
    const g = INGREDIENTS[id];
    return { pack: g.pack * sizeAt(id, a), byWeight: g.label === 'per lb', price: have.has(id) ? 0 : priceOf(id, a, prefs), fresh: isFresh(g) };
  });
  const uses = new Map(pool.map(r => [r.id, Object.entries(r.uses).map(([id, n]) => [at.get(id), n * a.people / 4])]));
  const need = new Float64Array(ids.length), least = leastWeight(a), deals = Object.keys(a.deals || {});
  const onSale = new Map(pool.map(r => [r.id, Math.min(2, deals.filter(id => r.uses[id]).length)]));
  const taste = tasteFor(prefs.tastes);
  const jitter = new Map(pool.map(r => [r.id, rand() * 4 - taste(r)]));
  const mainFor = new Map(pool.map(r => [r.id, mainOf(r)]));
  // Taste is priced in dollars so it stays balanced against real costs.
  const size = 0.5 + a.people / 4;
  return (chosen, strict = true) => {
    need.fill(0);
    for (const r of chosen) for (const [i, n] of uses.get(r.id)) need[i] += n;
    let total = 0, waste = 0;
    for (let i = 0; i < need.length; i++) {
      const g = info[i];
      if (!need[i] || !g.price) continue;
      const packs = packsFor(need[i], g.pack, g.byWeight, least), cost = packs * g.price;
      total += cost;
      if (g.fresh) waste += cost * Math.max(0, 1 - need[i] / (packs * g.pack));
    }
    // Inside a budget, money matters less than taste. With no budget, lean cheap without being stingy.
    let s = total * (a.budget ? 0.12 : 0.3) + waste * 0.8;
    if (a.budget && total > a.budget) s += strict ? 200 + (total - a.budget) * 25 : (total - a.budget) * 2.5;
    const seen = {}, mains = {}, kinds = {}, sauces = {};
    let dinners = 0, meatless = 0;
    for (const r of chosen) {
      seen[r.id] = (seen[r.id] || 0) + 1;
      const main = mainFor.get(r.id);
      kinds[r.kind] = (kinds[r.kind] || 0) + 1;
      if (r.sauce) sauces[r.sauce] = (sauces[r.sauce] || 0) + 1;
      mains[main] = (mains[main] || 0) + 1;
      if (!r.meals.includes('b')) { dinners++; if (['none', 'beans', 'tofu'].includes(main)) meatless++; }
      let t = jitter.get(r.id) - onSale.get(r.id) * 3.5;
      if (a.likes.includes(r.style)) t -= 7;
      else if (a.likes.length && r.style !== 'any') t += 2;
      if (recent.includes(r.id)) t += 3;
      // Someone who says they want to cook should get some real cooking.
      t += (a.effort - r.effort) * 1.2;
      s += t * size;
    }
    // Twice in a week is fine. A third time has to save real money.
    for (const id in seen) s += (seen[id] - 1) ** 2 * 14 * size + Math.max(0, seen[id] - 2) * 140;
    for (const m in mains) if (m !== 'none') s += Math.max(0, mains[m] - 2) ** 2 * 1.2 * size;
    // Three kinds of tacos in one week is not variety.
    for (const k in kinds) s += (kinds[k] - 1) ** 2 * 2.5 * size;
    for (const k in sauces) s += (sauces[k] - 1) * 5 * size;
    // Beans are the cheapest answer to everything, so without this every week is bean week.
    s += Math.max(0, meatless - Math.ceil(dinners / 3)) * 6 * size;
    return s;
  };
}

/** Meals needed, in calendar order. */
export const slotsFor = a => a.days.flatMap(date => ['b', 'l', 'd'].filter(m => a.meals.includes(m)).map(meal => ({ date, meal })));

export function missingMeals(a) {
  const pool = allowedRecipes(a);
  return a.meals.filter(m => !pool.some(r => r.meals.includes(m)));
}

export function makePlan(a, { prefs = {}, recent = [], seed = Date.now(), have = ownedItems(a), today = '' } = {}) {
  const slots = slotsFor(a);
  const all = allowedRecipes(a);
  if (!slots.length || missingMeals(a).length) return null;
  const rand = seeded(seed);
  const pool = sample(all, a, rand);
  const options = slots.map(s => choicesFor(s, pool, today, prefs.tastes));
  const score = scorer(pool, a, prefs, recent, rand, have);
  let best = null, bestScore = Infinity;
  const improve = (pick, strict) => {
    let now = score(pick, strict);
    for (let improved = true; improved;) {
      improved = false;
      for (let i = 0; i < pick.length; i++) {
        for (const r of options[i]) {
          const old = pick[i];
          if (r === old) continue;
          pick[i] = r;
          const s = score(pick, strict);
          if (s < now - 1e-9) { now = s; improved = true; } else pick[i] = old;
        }
      }
    }
    return now;
  };
  // Lean toward the budget first, then insist on it. Insisting from the start finds one cheap meal
  // and repeats it, because every step toward variety looks too expensive on its own.
  const tryFrom = pick => {
    if (a.budget) improve(pick, false);
    const now = improve(pick, true);
    if (now < bestScore) { bestScore = now; best = [...pick]; }
  };
  for (let round = 0; round < 3; round++) tryFrom(options.map(o => o[Math.floor(rand() * o.length)]));
  // A tight budget often needs the same few packages shared by several meals, which changing one
  // meal at a time can miss. Starting from the cheapest repeated meals finds those plans.
  if (a.budget && costOf(best, a, prefs, have) > a.budget) {
    const cheap = options.map(o => [...o].sort((x, y) => alone(x, slots.length) - alone(y, slots.length)));
    for (let k = 0; k < 6; k++) tryFrom(cheap.map(o => o[Math.min(k, o.length - 1)]));
    for (let k = 0; k < 4; k++) tryFrom(cheap.map((o, i) => o[Math.min((i + k) % 3 + k, o.length - 1)]));
  }
  return arrange(slots, best, today);

  function alone(r, n) { return costOf(Array(n).fill(r), a, prefs, have); }
}
const costOf = (recipes, a, prefs, have) => buildCart(recipes.map(r => r.id), a, prefs, have).total;

// Leave out disliked meals, and anything started the night before for today, unless nothing else fits.
function choicesFor(slot, pool, today, tastes = {}) {
  const right = pool.filter(r => r.meals.includes(slot.meal));
  const ready = right.filter(r => !r.ahead || slot.date !== today);
  const wanted = ready.filter(r => tastes[r.id] !== -1);
  return wanted.length ? wanted : ready.length ? ready : right;
}

// Cook what spoils first, and keep repeats apart.
function arrange(slots, picks, today) {
  const out = slots.map(s => ({ ...s }));
  for (const meal of ['b', 'l', 'd']) {
    const at = slots.map((s, i) => i).filter(i => slots[i].meal === meal);
    const left = at.map(i => picks[i]).sort((x, y) => firstToSpoil(x) - firstToSpoil(y));
    let last = null;
    for (const i of at) {
      const fine = r => !r.ahead || slots[i].date !== today;
      const sameDay = new Set(out.filter(x => x.date === slots[i].date && x.recipe).map(x => x.recipe));
      let k = left.findIndex(r => r.id !== last && !sameDay.has(r.id) && fine(r));
      // A meal that fills half of what is left has to go now, or its copies end up back to back.
      const often = left.findIndex(r => r.id !== last && !sameDay.has(r.id) && fine(r) && left.filter(x => x === r).length * 2 > left.length - 1);
      if (often >= 0) k = often;
      if (k < 0) k = Math.max(0, left.findIndex(fine));
      const [r] = left.splice(k, 1);
      out[i].recipe = last = r.id;
    }
  }
  // Still the same dish twice in one day? Trade with another day where that fixes it.
  const twice = (x, i) => out.some((o, k) => k !== i && o.date === x.date && o.recipe === x.recipe);
  const tooSoon = x => recipeById(x.recipe).ahead && x.date === today;
  for (let i = 0; i < out.length; i++) {
    if (!twice(out[i], i)) continue;
    for (let k = 0; k < out.length && twice(out[i], i); k++) {
      if (out[k].meal !== out[i].meal || out[k].date === out[i].date) continue;
      const flip = () => { [out[i].recipe, out[k].recipe] = [out[k].recipe, out[i].recipe]; };
      flip();
      if (twice(out[i], i) || twice(out[k], k) || tooSoon(out[i]) || tooSoon(out[k])) flip();
    }
  }
  return out;
}
const firstToSpoil = r => Math.min(...Object.keys(r.uses).map(id => INGREDIENTS[id].keeps || 99));

/** Best replacement for one meal, leaving the rest alone. `skip` holds ids already turned down. */
export function swapMeal(plan, index, a, { prefs = {}, skip = [], seed = 1, have = ownedItems(a), today = '' } = {}) {
  const rand = seeded(seed), base = plan.map(s => recipeById(s.recipe));
  const pool = sample(allowedRecipes(a), a, rand);
  const score = scorer([...new Set([...pool, ...base])], a, prefs, [], rand, have);
  let best = null, bestScore = Infinity;
  const open = choicesFor(plan[index], pool, today, prefs.tastes).filter(r => r.id !== plan[index].recipe && !skip.includes(r.id));
  // Someone asking for a change doesn't want a meal they already have this week.
  const unused = open.filter(r => !base.includes(r));
  for (const r of unused.length ? unused : open) {
    const trial = [...base]; trial[index] = r;
    const s = score(trial);
    if (s < bestScore) { bestScore = s; best = r; }
  }
  return best && plan.map((s, i) => i === index ? { ...s, recipe: best.id } : s);
}

const dayNumber = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5;

/** Raw meat or fish that has to be frozen if you shop on the first cooking day. */
export function freezeFirst(plan, index) {
  const gap = dayNumber(plan[index].date) - dayNumber(plan[0].date);
  return Object.keys(recipeById(plan[index].recipe).uses)
    .map(id => INGREDIENTS[id])
    .filter(i => (i.aisle === 'Meat and fish' || i.id === 'rotisserie') && gap > i.keeps);
}

/** A level outside this range means a typo or a receipt for a different list. */
export const believable = level => level >= 0.5 && level <= 2;

/** Work out a store's real price level from a receipt. Prices fixed by hand are left as they are. */
export function learnLevel(paid, cart, a, prefs = {}) {
  const current = levelOf(a, prefs);
  const fixed = prefs.prices?.[a.store] || {};
  let known = 0, guessed = 0;
  for (const i of cart.items) if (!i.owned) (i.id in fixed ? (known += i.cost) : (guessed += i.cost));
  if (guessed <= 0) return current;
  return current * (paid - known) / guessed;
}
