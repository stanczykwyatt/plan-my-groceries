import { INGREDIENTS, BASICS } from './ingredients.js';
import { RECIPES } from './recipes.js';
import { perServing, SHARE } from './nutrition.js';
import { craving, vocabulary, matches } from './crave.js';
import { SIGNATURES, LISTED, generate, coreOf, dishOf, topUses, partners } from './generator.js';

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
  { id: 'chicken', label: 'Chicken and turkey', tags: ['chicken'] },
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
/** Minutes you are actually busy. Slow cooker meals mostly look after themselves. */
export const busyMins = r => r.mins > 120 ? 15 : r.mins;

let last = { key: null };
/** Everything that fits the answers: written recipes, short lists, and signatures to build dinners from. */
export function fitting(a) {
  const key = JSON.stringify([a.avoid, a.gear, a.fancy, a.time]);
  if (last.key === key) return last;
  const banned = new Set(a.avoid.flatMap(id => AVOIDS.find(x => x.id === id).tags));
  const gear = new Set(a.gear), time = a.time || Infinity;
  const clean = id => !INGREDIENTS[id].tags.some(t => banned.has(t));
  const ok = r => r.fancy <= a.fancy && busyMins(r) <= time && r.gear.some(set => set.every(g => gear.has(g))) && ![...recipeTags(r.id)].some(t => banned.has(t));
  const signs = [];
  let count = 0;
  for (const x of SIGNATURES) {
    const d = dishOf(x);
    if (x.fancy > a.fancy || d.mins > time || (d.spicy && banned.has('spicy')) || !d.gear.some(set => set.every(g => gear.has(g))) || !coreOf(x).every(clean)) continue;
    // Sweet potatoes need longer in a pan, so leave them out when time is short.
    const veg = x.veg.filter(v => clean(v) && !(v === 'sweetpotato' && d.mins + 5 > time)), tops = a.fancy > 1 ? x.tops.filter(t => topUses(t).every(clean)) : [];
    if (!veg.length || (x.mustTop && a.fancy > 1 && !tops.length)) continue;
    signs.push({ ...x, veg, tops });
    count += a.fancy > 1 ? (veg.length + veg.length * (veg.length - 1) / 2) * (tops.length + 1) : veg.length;
  }
  const classics = RECIPES.filter(ok), listed = LISTED.map(generate).filter(ok);
  last = { key, classics, listed, signs, count: count + classics.length + listed.length };
  return last;
}

// Comparing every recipe for every slot would be slow, so each plan draws a fresh mix. Vegetables and
// toppings come mostly from one small basket, so the meals in a plan share what you buy.
function sample(a, rand, used) {
  const { classics, listed, signs } = fitting(a);
  const mixed = list => list.map(x => [rand(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const sale = new Set(Object.keys(a.deals || {}));
  const basket = new Set([...mixed([...new Set(signs.flatMap(x => x.veg))]).slice(0, 7), ...mixed([...new Set(signs.flatMap(x => x.tops))]).slice(0, 8), ...sale]);
  const pick = list => {
    const near = list.filter(x => basket.has(x)), from = near.length && rand() < 0.85 ? near : list;
    return from[Math.floor(rand() * from.length)];
  };
  const out = classics.filter(r => !used.has(r.sign)), perKind = {};
  let left = 130;
  for (const x of mixed(signs.filter(x => !used.has(`${x.kind}.${x.pid}.${x.sid}`))).sort((x, y) => rank(y) - rank(x))) {
    if (!left) break;
    const key = x.kind + x.cuisine, cap = a.likes.includes(x.cuisine) ? 9 : a.likes.length || OFTEN_LESS.has(x.cuisine) ? 3 : 6;
    if ((perKind[key] = (perKind[key] || 0) + 1) > cap) continue;
    const v = pick(x.veg), second = a.fancy > 1 && x.veg.length > 1 && (a.fancy === 3 || rand() < 0.7) ? pick(partners(x, v)) ?? '-' : '-';
    const [v1, v2] = second !== '-' && x.veg.indexOf(second) < x.veg.indexOf(v) ? [second, v] : [v, second];
    const top = x.tops.length && (a.fancy === 3 || x.mustTop || rand() < 0.75) ? pick(x.tops) : '-';
    const made = generate(x.make(v1, v2, top));
    // The real time depends on the parts, so check it now that they are chosen.
    if (a.time && busyMins(made) > a.time) { perKind[key]--; continue; }
    out.push(made);
    left--;
  }
  const fresh = mixed(listed.filter(r => !used.has(r.sign)));
  return [...out, ...fresh.filter(r => r.meals.includes('l')).slice(0, 45), ...fresh.filter(r => r.meals.includes('b')).slice(0, 35)];

  function rank(x) { return (a.likes.includes(x.cuisine) ? 1 : 0) + (sale.has(x.pid) ? 1 : 0); }
}

const DAY = 864e5;
const OFTEN_LESS = new Set(['mexican', 'thai', 'indian', 'middleeast']);
const YEARS = 2;
/**
 * What has been cooked before, from a list of [recipe id, "2026-12-14"]. A lunch or dinner with the
 * same dish, protein and sauce stays away for two years, breakfast for three weeks.
 */
export function memory(history = [], today = '') {
  const now = Date.parse(today || '2100-01-01'), used = new Set(), ago = new Map(), sauces = {}, pairs = {};
  for (const [id, date] of history) {
    const r = recipeById(id), days = (now - Date.parse(date)) / DAY;
    if (!r) continue;
    ago.set(r.sign, Math.min(days, ago.get(r.sign) ?? Infinity));
    if (days < (r.meals.includes('b') && r.meals.length === 1 ? 21 : 365 * YEARS)) used.add(r.sign);
    if (days < 15 && r.sauce) sauces[r.sauce] = (sauces[r.sauce] || 0) + 1;
    if (days < 10) pairs[r.kind + mainOf(r)] = 1;
  }
  return { used, ago, sauces, pairs };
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

const MEAT = ['turkey', 'beef', 'pork', 'chicken', 'fish', 'shellfish'];
const mainOf = r => [...MEAT, 'beans'].find(t => recipeTags(r.id).has(t)) || ['tofu', 'tempeh', 'paneer', 'halloumi', 'plantground'].find(x => r.uses[x]) || 'none';

// What the shopper said about past meals, spread to dishes that share a sauce, a kind or a protein.
const traits = r => [r.sauce && 's:' + r.sauce, r.kind && 'k:' + r.kind, 'm:' + mainOf(r), 'y:' + r.cuisine].filter(Boolean);
export function tasteFor(tastes = {}) {
  const sum = {};
  for (const [id, v] of Object.entries(tastes)) {
    const r = recipeById(id);
    if (r) for (const t of traits(r)) sum[t] = (sum[t] || 0) + v;
  }
  const soft = n => n / (1 + Math.abs(n) / 2);
  return r => (tastes[r.id] === 1 ? 3 : 0) + traits(r).reduce((s, t) => s + soft(sum[t] || 0) * 1.3, 0);
}

function scorer(pool, a, prefs, recent, rand, have, past = memory(), slots = [], linked = []) {
  const goals = { b: mealGoal(a, 'b'), l: mealGoal(a, 'l'), d: mealGoal(a, 'd') };
  const wanted = new Map(pool.map(r => [r.id, craves(a, r)]));
  // A craving gets about half the cooked meals, so a week of soup still has other things in it.
  const enough = Math.max(2, Math.ceil(slots.filter((m, i) => m !== 'b' && !(linked[i] >= 0)).length / 2));
  const feeds = new Set(linked.filter(i => i >= 0));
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
    let craved = 0;
    let dinners = 0, meatless = 0;
    chosen.forEach((r, at) => {
      // A leftover lunch is the same food as last night: its cost counts, the rest already did.
      if (linked[at] >= 0) return;
      seen[r.sign] = (seen[r.sign] || 0) + 1;
      const main = mainFor.get(r.id);
      kinds[r.kind] = (kinds[r.kind] || 0) + 1;
      if (r.sauce) sauces[r.sauce] = (sauces[r.sauce] || 0) + 1;
      mains[main] = (mains[main] || 0) + 1;
      if (!r.meals.includes('b')) { dinners++; if (!MEAT.includes(main)) meatless++; }
      let t = jitter.get(r.id) - onSale.get(r.id) * 3.5;
      if (a.likes.includes(r.cuisine)) t -= 7;
      else if (a.likes.length) t += 2;
      // Most weeks lean on American, European and East Asian food.
      if (!a.likes.length && OFTEN_LESS.has(r.cuisine)) t += 2;
      if (recent.includes(r.id)) t += 6;
      // If a dish has to come back, let it be the one you haven't had for longest.
      if (past.ago.has(r.sign)) t += 14 * (1 - Math.min(365, past.ago.get(r.sign)) / 365) + 4;
      // Something different from the last couple of weeks.
      t += Math.min(3, past.sauces[r.sauce] || 0) * 3 + (past.pairs[r.kind + main] ? 3 : 0);
      // Someone who says they want to cook should get some real cooking.
      t += (a.fancy - r.fancy) * 1.5;
      // Lunch is quick. Dinner is a proper cooked meal.
      if (slots[at] === 'l') t += Math.max(0, busyMins(r) - 20) * 0.4;
      if (feeds.has(at) && !keepsWell(r)) t += 14;
      t += goalMiss(r, goals[slots[at]]);
      // What they said they're craving comes first. Variety rules still stop it taking over the week.
      if ((wanted.get(r.id) ?? craves(a, r)) && craved++ < enough) t -= 12;
      s += t * size;
    });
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
/**
 * Meals needed, in calendar order. With leftovers on, a lunch the day after a planned dinner is that
 * dinner, cooked in a bigger batch the night before. "mix" does that every other day.
 */
export function slotsFor(a) {
  const out = a.days.flatMap(date => ['b', 'l', 'd'].filter(m => a.meals.includes(m)).map(meal => ({ date, meal })));
  if (!a.meals.includes('l') || !a.meals.includes('d') || !['leftovers', 'mix'].includes(a.lunch)) return out;
  let turn = 0;
  out.forEach((x, i) => {
    if (x.meal !== 'l') return;
    const yesterday = out.findIndex(y => y.meal === 'd' && dayNumber(y.date) === dayNumber(x.date) - 1);
    if (yesterday >= 0 && (a.lunch === 'leftovers' || turn++ % 2 === 0)) x.from = yesterday;
  });
  return out;
}
/** Point leftover lunches at whatever their dinner is now. */
export const relink = slots => slots.map(x => x.from == null ? x : { ...x, recipe: slots[x.from].recipe, leftover: true });

// Dishes that are just as good reheated the next day.
const KEEPS = 'bowl ricebowl noodles padthai udon friedrice curry naancurry soup toastsoup pasta pasta4 orzo tray tray2 mash eggnoodles stuffedpeppers couscous loadedsweet chili potato enchiladas'.split(' ');
export const keepsWell = r => KEEPS.includes(r.kind);

/** Calories and protein a meal should aim at, per person, or null for no goal. */
export function mealGoal(a, meal) {
  const share = SHARE[meal];
  if (a.goal === 'numbers' && a.kcal > 0) return { kcal: a.kcal * share, protein: (a.protein || 0) * share, near: 0.15 };
  if (a.goal === 'protein') return { protein: { b: 25, l: 35, d: 40 }[meal] };
  if (a.goal === 'lighter') return { most: { b: 400, l: 550, d: 600 }[meal] };
  if (a.goal === 'fuller') return { least: { b: 450, l: 650, d: 800 }[meal] };
  return null;
}
/** How far a recipe misses a goal, in rough "taste points". */
export function goalMiss(r, goal) {
  if (!goal) return 0;
  const [kcal, protein] = perServing(r);
  let miss = 0;
  if (goal.kcal) miss += Math.max(0, Math.abs(kcal - goal.kcal) / goal.kcal - goal.near) * 25;
  if (goal.protein) miss += Math.max(0, goal.protein - protein) / goal.protein * 30;
  if (goal.most) miss += Math.max(0, kcal - goal.most) / goal.most * 25;
  if (goal.least) miss += Math.max(0, goal.least - kcal) / goal.least * 25;
  return miss;
}

export function missingMeals(a) {
  const { classics, listed, signs } = fitting(a);
  return a.meals.filter(m => !(m !== 'b' && signs.length) && ![...classics, ...listed].some(r => r.meals.includes(m) || (m === 'd' && r.meals.includes('l'))));
}

/** Recipes to choose from. When the memory leaves too little for a meal, the oldest rule gives way. */
/** Does this recipe fit what was typed into the craving box, and the "only my cuisines" choice? */
export function craves(a, r) {
  const want = craving(a.crave);
  if (!want) return false;
  if (a.craveMine && a.likes.length && !a.likes.includes(r.cuisine)) return false;
  return matches(want, vocabulary(r, recipeTags(r.id)));
}

/**
 * Recipes that answer a craving. For generated dinners the vegetables and topping are chosen to fit
 * too, so "mushroom pasta" finds a pasta and gives it mushrooms.
 */
export function cravedRecipes(a, rand = Math.random, limit = 80) {
  const want = craving(a.crave);
  if (!want) return [];
  const { classics, listed, signs } = fitting(a), out = [...classics, ...listed].filter(r => craves(a, r));
  const shuffled = signs.map(x => [rand(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  for (const x of shuffled) {
    if (out.length >= limit) break;
    if (a.craveMine && a.likes.length && !a.likes.includes(x.cuisine)) continue;
    // Try the plainest version first, then each vegetable and topping, and keep the first that fits.
    const tries = [[x.veg[0], '-', '-'], ...x.veg.map(v => [v, '-', '-']), ...x.tops.map(t => [x.veg[0], '-', t]), ...x.veg.flatMap(v => x.tops.map(t => [v, '-', t]))];
    for (const [v, w, t] of tries) {
      if (t !== '-' && a.fancy < 2) continue;
      const made = generate(x.make(v, w, t));
      if (made && (!a.time || busyMins(made) <= a.time) && craves(a, made)) { out.push(made); break; }
    }
  }
  return out;
}

/** About how many dishes fit a craving, for the live count under the box. */
export const cravingCount = a => craving(a.crave) ? cravedRecipes(a, () => 0.5, 400).length : 0;

function poolFor(a, rand, past) {
  const pool = sample(a, rand, past.used);
  for (const r of cravedRecipes(a, rand)) if (!past.used.has(r.sign) && !pool.includes(r)) pool.push(r);
  const short = a.meals.filter(m => pool.filter(r => r.meals.includes(m)).length < 12);
  if (short.length) for (const r of sample(a, rand, new Set())) if (r.meals.some(m => short.includes(m)) && !pool.includes(r)) pool.push(r);
  return pool;
}

export function makePlan(a, { prefs = {}, recent = [], history = [], seed = Date.now(), have = ownedItems(a), today = '' } = {}) {
  const slots = slotsFor(a);
  if (!slots.length || missingMeals(a).length) return null;
  const rand = seeded(seed);
  const past = memory(history, today || a.days[0]);
  const pool = poolFor(a, rand, past);
  const linked = slots.map(x => x.from ?? -1);
  const options = slots.map(s => choicesFor(s.from == null ? s : { ...s, meal: 'd' }, pool, today, prefs.tastes));
  const raw = scorer(pool, a, prefs, recent, rand, have, past, slots.map(x => x.meal), linked);
  // Leftover lunches always copy their dinner before a plan is scored.
  const score = (pick, strict) => { linked.forEach((f, i) => { if (f >= 0) pick[i] = pick[f]; }); return raw(pick, strict); };
  let best = null, bestScore = Infinity;
  const improve = (pick, strict) => {
    let now = score(pick, strict);
    for (let improved = true; improved;) {
      improved = false;
      for (let i = 0; i < pick.length; i++) {
        if (linked[i] >= 0) continue;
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
  linked.forEach((f, i) => { if (f >= 0) best[i] = best[f]; });
  return relink(arrange(slots, best, today));

  function alone(r, n) { return costOf(Array(n).fill(r), a, prefs, have); }
}
const costOf = (recipes, a, prefs, have) => buildCart(recipes.map(r => r.id), a, prefs, have).total;

// The same dish with other vegetables is still the same dish.
const signsOf = ids => new Set(ids.map(id => recipeById(id)?.sign));

// Leave out disliked meals, and anything started the night before for today, unless nothing else fits.
function choicesFor(slot, pool, today, tastes = {}) {
  // With nothing to cook on, a lunch style meal still makes a dinner.
  const fits = m => pool.filter(r => r.meals.includes(m)), right = fits(slot.meal).length || slot.meal !== 'd' ? fits(slot.meal) : fits('l');
  const ready = right.filter(r => !r.ahead || slot.date !== today);
  const disliked = signsOf(Object.keys(tastes).filter(id => tastes[id] === -1));
  const wanted = ready.filter(r => !disliked.has(r.sign));
  return wanted.length ? wanted : ready.length ? ready : right;
}

// Cook what spoils first, and keep repeats apart.
function arrange(slots, picks, today) {
  const out = slots.map(s => ({ ...s }));
  for (const meal of ['b', 'l', 'd']) {
    const at = slots.map((s, i) => i).filter(i => slots[i].meal === meal && slots[i].from == null);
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
    if (out[i].from != null || !twice(out[i], i)) continue;
    for (let k = 0; k < out.length && twice(out[i], i); k++) {
      if (out[k].meal !== out[i].meal || out[k].date === out[i].date || out[k].from != null || out[i].from != null) continue;
      const flip = () => { [out[i].recipe, out[k].recipe] = [out[k].recipe, out[i].recipe]; };
      flip();
      if (twice(out[i], i) || twice(out[k], k) || tooSoon(out[i]) || tooSoon(out[k])) flip();
    }
  }
  return out;
}
const firstToSpoil = r => Math.min(...Object.keys(r.uses).map(id => INGREDIENTS[id].keeps || 99));

/** Best replacement for one meal, leaving the rest alone. `skip` holds ids already turned down. */
export function swapMeal(plan, index, a, { prefs = {}, skip = [], history = [], seed = 1, have = ownedItems(a), today = '' } = {}) {
  const rand = seeded(seed), base = plan.map(s => recipeById(s.recipe));
  const past = memory(history, today || plan[0].date), pool = poolFor(a, rand, past);
  const linked = plan.map(x => x.from ?? -1);
  const raw = scorer([...new Set([...pool, ...base])], a, prefs, [], rand, have, past, plan.map(x => x.meal), linked);
  const score = trial => { linked.forEach((f, i) => { if (f >= 0) trial[i] = trial[f]; }); return raw(trial); };
  let best = null, bestScore = Infinity;
  const refused = signsOf([plan[index].recipe, ...skip]), planned = signsOf(plan.map(s => s.recipe));
  const open = choicesFor(plan[index], pool, today, prefs.tastes).filter(r => !refused.has(r.sign));
  // Someone asking for a change doesn't want a meal they already have this week.
  const unused = open.filter(r => !planned.has(r.sign));
  for (const r of unused.length ? unused : open) {
    const trial = [...base]; trial[index] = r;
    const s = score(trial);
    if (s < bestScore) { bestScore = s; best = r; }
  }
  return best && relink(plan.map((s, i) => i === index ? { ...s, recipe: best.id } : s));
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

/** Shelf goods left after a plan, so the next one doesn't buy chili powder again. */
export function leftovers(cart, stock = {}) {
  const out = { ...stock };
  for (const i of cart.items) {
    if (INGREDIENTS[i.id].aisle !== 'Pantry') continue;
    const left = i.owned ? (stock[i.id] || 0) - i.need : (stock[i.id] || 0) + i.left;
    if (left > INGREDIENTS[i.id].pack * 0.05) out[i.id] = Math.round(left * 100) / 100; else delete out[i.id];
  }
  return out;
}
/** Leftovers worth counting on. */
export const inStock = stock => Object.keys(stock || {}).filter(id => INGREDIENTS[id] && stock[id] >= INGREDIENTS[id].pack * 0.2);
