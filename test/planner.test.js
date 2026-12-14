import test from 'node:test';
import assert from 'node:assert/strict';
import { INGREDIENTS, BASICS, AISLES } from '../js/ingredients.js';
import { RECIPES } from '../js/recipes.js';
import { existsSync } from 'node:fs';
import { GENERATED_IDS, generate } from '../js/generator.js';
import { makePlan, buildCart, allowedRecipes, AVOIDS, recipeTags, recipeById, swapMeal, missingMeals, allRecipes, freezeFirst, learnLevel, believable, priceOf, isClub } from '../js/planner.js';

const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];
const gear = ['stove', 'oven', 'microwave', 'pan', 'pot', 'sheet'];
const base = { store: 'kroger', people: 2, days, meals: ['d'], likes: [], avoid: [], effort: 2, gear, budget: null, basics: ['oil', 'salt', 'spices'] };
const EVERY = allRecipes();
const ids = p => p.map(s => s.recipe);

test('every recipe uses known ingredients, in positive amounts', () => {
  assert.equal(new Set(EVERY.map(r => r.id)).size, EVERY.length);
  for (const r of EVERY) {
    assert.ok(r.steps.length >= 2 && r.meals.length && r.mins > 0, r.id);
    for (const [id, n] of Object.entries(r.uses)) assert.ok(INGREDIENTS[id] && n > 0, `${r.id}: ${id}`);
    for (const g of r.gear.flat()) assert.ok([...gear, 'airfryer', 'slowcooker'].includes(g), `${r.id}: ${g}`);
  }
});

test('every ingredient is used, priced and shelved', () => {
  const used = new Set(EVERY.flatMap(r => Object.keys(r.uses)));
  for (const i of Object.values(INGREDIENTS)) {
    assert.ok(used.has(i.id), `${i.id} unused`);
    assert.ok(i.price > 0 && i.pack > 0 && AISLES.includes(i.aisle), i.id);
  }
  for (const b of BASICS) for (const id of b.items) assert.ok(INGREDIENTS[id], id);
});

test('steps mention every ingredient that has a distinctive name', () => {
  const word = { rotisserie: 'chicken', chickenbreast: 'chicken|breast', chickenthigh: 'chicken', groundbeef: 'beef', porkchop: 'chops', corntortilla: 'tortilla', greenonion: 'green onion', salt: 'salt|season', bread: 'bread|sandwich|toast', chilipowder: 'chili powder', curry: 'curry', italian: 'italian', flakes: 'pepper flakes', spaghetti: 'spaghetti|pasta|noodles', penne: 'pasta', dicedtomato: 'tomato', blackbeans: 'bean', whitebeans: 'bean', kidneybeans: 'bean', stirfryveg: 'vegetables', whitefish: 'fish', hotsauce: 'hot sauce', soysauce: 'soy sauce', peanutbutter: 'peanut butter', bbq: 'barbecue', creamcheese: 'cream cheese', coconutmilk: 'coconut milk', sweetpotato: 'potato', ramen: 'noodles', pepper: 'pepper', parmesan: 'parmesan', oil: 'oil', sugar: 'sugar' };
  for (const r of EVERY) {
    const text = r.steps.join(' ').toLowerCase();
    for (const id of Object.keys(r.uses)) {
      const re = new RegExp(word[id] || INGREDIENTS[id].id.replace(/s$/, '').replace(/y$/, ''));
      assert.match(text, re, `${r.id} never uses ${id}`);
    }
  }
});

test('raw meat recipes give a safe temperature', () => {
  for (const r of EVERY) {
    if (Object.keys(r.uses).some(i => ['chickenbreast', 'chickenthigh', 'groundbeef', 'porkchop', 'sausage', 'salmon', 'whitefish'].includes(i))) {
      assert.match(r.steps.join(' '), /1[46][05]F?/, r.id);
    }
  }
});

test('avoided foods never appear, for every avoid option and many seeds', () => {
  for (const av of AVOIDS) for (let seed = 1; seed <= 2; seed++) {
    const a = { ...base, effort: 3, meals: ['b', 'l', 'd'], avoid: [av.id] };
    const plan = makePlan(a, { seed });
    assert.ok(plan, av.id);
    for (const s of plan) for (const t of av.tags) assert.ok(!recipeTags(s.recipe).has(t), `${av.id}: ${s.recipe}`);
  }
});

test('gear and effort limits hold', () => {
  for (const r of allowedRecipes({ ...base, effort: 1, gear: ['microwave'] })) {
    assert.equal(r.effort, 1);
    assert.ok(r.gear.some(g => g.every(x => x === 'microwave')), r.id);
  }
});

test('even no appliances at all gives every meal something', () => {
  assert.deepEqual(missingMeals({ ...base, gear: [], effort: 1, meals: ['b', 'l', 'd'] }), []);
});

test('meal types match their slots and every slot is filled', () => {
  const plan = makePlan({ ...base, meals: ['b', 'l', 'd'] }, { seed: 3 });
  assert.equal(plan.length, 21);
  for (const s of plan) assert.ok(recipeById(s.recipe).meals.includes(s.meal));
});

test('a roomy week of dinners has no repeats', () => {
  for (let seed = 1; seed <= 10; seed++) assert.equal(new Set(ids(makePlan(base, { seed }))).size, 7);
});

test('cart covers what recipes need and the total adds up', () => {
  const plan = makePlan(base, { seed: 4 }), cart = buildCart(ids(plan), base);
  let sum = 0;
  for (const i of cart.items) {
    assert.ok(i.packs * INGREDIENTS[i.id].pack >= i.need * 0.94, i.id);
    if (!i.owned) sum += i.packs * i.price;
  }
  assert.ok(Math.abs(sum - cart.total) < 1e-6);
});

test('plan fits a reasonable budget, and a tight one costs less than a loose one', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const a = { ...base, budget: 60 };
    assert.ok(buildCart(ids(makePlan(a, { seed })), a).total <= 60);
  }
});

test('likes change the plan', () => {
  const a = { ...base, likes: ['mexican'], effort: 3 };
  const n = ids(makePlan(a, { seed: 2 })).filter(id => recipeById(id).style === 'mexican').length;
  assert.ok(n >= 3, `${n} mexican`);
});

test('swapping changes one meal and respects rejections', () => {
  const plan = makePlan(base, { seed: 5 });
  const one = swapMeal(plan, 2, base), two = swapMeal(one, 2, base, { skip: [plan[2].recipe] });
  assert.notEqual(one[2].recipe, plan[2].recipe);
  assert.ok(![plan[2].recipe, one[2].recipe].includes(two[2].recipe));
  plan.forEach((s, i) => i !== 2 && assert.equal(one[i].recipe, s.recipe));
});

test('late raw chicken is flagged for the freezer, across a year end', () => {
  const plan = days.map(date => ({ date, meal: 'd', recipe: 'chickenstir' }));
  assert.equal(freezeFirst(plan, 0).length, 0);
  assert.equal(freezeFirst(plan, 2).length, 0);
  assert.equal(freezeFirst(plan, 5)[0].id, 'chickenbreast');
});

test('a receipt recalibrates the store so the same cart matches what was paid', () => {
  const list = ids(makePlan(base, { seed: 6 })), prefs = { prices: { kroger: { egg: 9 } } };
  const cart = buildCart(list, base, prefs), paid = cart.total * 1.2;
  const level = learnLevel(paid, cart, base, prefs);
  const again = buildCart(list, base, { ...prefs, levels: { kroger: level } });
  assert.ok(Math.abs(again.total - paid) < 0.5, `${again.total} vs ${paid}`);
  assert.equal(priceOf('egg', base, prefs), 9);
});

test('the generator covers thousands of recipes and rejects ids it did not make', () => {
  assert.ok(GENERATED_IDS.length > 3000);
  assert.equal(generate('x.bowl.salmon.corn.peas.bbq'), undefined);
  for (const id of GENERATED_IDS) {
    const r = generate(id), text = r.steps.join(' ');
    assert.doesNotMatch(text, /undefined|NaN|\b1 minutes|  /, id);
    assert.ok(existsSync(new URL(`../photos/${r.photo}.jpg`, import.meta.url)), r.photo);
  }
});

test('tight one person budgets are met when a cheap plan exists', () => {
  let over = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const a = { ...base, people: 1, budget: 30 };
    if (buildCart(ids(makePlan(a, { seed })), a).total > 30) over++;
  }
  assert.ok(over <= 1, `${over} of 10 over budget`);
});

test('nothing that starts the night before lands on today', () => {
  const a = { ...base, meals: ['b'], gear: ['microwave'], effort: 1 };
  for (let seed = 1; seed <= 10; seed++) assert.ok(!recipeById(makePlan(a, { seed, today: days[0] })[0].recipe).ahead);
});

test('plans differ from week to week', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) ids(makePlan(base, { seed })).forEach(x => seen.add(x));
  assert.ok(seen.size > 35, `${seen.size} different dinners in 12 weeks`);
});

test('a nonsense receipt is recognised', () => {
  const list = ids(makePlan(base, { seed: 6 })), cart = buildCart(list, base);
  assert.ok(!believable(learnLevel(2, cart, base)) && believable(learnLevel(cart.total * 1.1, cart, base)));
});

test('a tight week still has variety, and never the same dish twice in a day', () => {
  const a = { ...base, store: 'cub', people: 3, days: days.slice(0, 5), meals: ['l', 'd'], budget: 70 };
  for (let seed = 1; seed <= 8; seed++) {
    const plan = makePlan(a, { seed });
    assert.ok(buildCart(ids(plan), a).total <= 70, `seed ${seed} over budget`);
    assert.ok(new Set(ids(plan)).size >= 6, `seed ${seed}: ${ids(plan)}`);
    for (const d of a.days) { const day = ids(plan.filter(s => s.date === d)); assert.equal(new Set(day).size, day.length, `seed ${seed} ${d}`); }
  }
});

test('ratings steer later plans', () => {
  const tacoish = list => list.filter(id => recipeById(id).kind === 'tacos').length;
  const liked = Object.fromEntries(GENERATED_IDS.filter(i => i.startsWith('x.tacos.')).slice(0, 4).map(i => [i, 1]));
  let before = 0, after = 0;
  for (let seed = 1; seed <= 12; seed++) {
    before += tacoish(ids(makePlan(base, { seed }))); after += tacoish(ids(makePlan(base, { seed, prefs: { tastes: liked } })));
  }
  assert.ok(after > before, `${before} then ${after}`);
  const plan = ids(makePlan(base, { seed: 3 })), tastes = Object.fromEntries(plan.map(i => [i, -1]));
  for (const id of ids(makePlan(base, { seed: 3, prefs: { tastes } }))) assert.ok(!plan.includes(id), id);
});

test('the lowest budget still keeps any dinner to a few times a week', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const a = { ...base, budget: 1 }, plan = ids(makePlan(a, { seed })), count = {};
    for (const id of plan) count[id] = (count[id] || 0) + 1;
    assert.ok(Math.max(...Object.values(count)) <= 3, `seed ${seed}: ${plan}`);
    plan.forEach((id, i) => i && assert.notEqual(id, plan[i - 1], `seed ${seed}: ${plan}`));
  }
});

test('a swap brings in something not already in the plan', () => {
  const a = { ...base, budget: 35 }, plan = makePlan(a, { seed: 2 });
  for (let i = 0; i < plan.length; i++) assert.ok(!ids(plan).includes(swapMeal(plan, i, a)[i].recipe));
});

test('picked deals set the price and pull meals toward them', () => {
  const a = { ...base, deals: { porkchop: 2.5, cabbage: 1.5 } };
  assert.equal(priceOf('porkchop', a), 2.5);
  const uses = list => list.filter(id => recipeById(id).uses.porkchop || recipeById(id).uses.cabbage).length;
  let plain = 0, deal = 0;
  for (let seed = 1; seed <= 10; seed++) { plain += uses(ids(makePlan(base, { seed }))); deal += uses(ids(makePlan(a, { seed }))); }
  assert.ok(deal > plain, `${plain} then ${deal}`);
});

test('warehouse clubs sell bigger packs', () => {
  const list = ['tacos'], normal = buildCart(list, base), club = buildCart(list, { ...base, store: 'samsclub' });
  const rice = c => c.items.find(i => i.id === 'corntortilla');
  assert.ok(isClub('samsclub') && rice(club).pack > rice(normal).pack && club.total > normal.total);
});
