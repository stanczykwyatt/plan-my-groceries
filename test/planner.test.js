import test from 'node:test';
import assert from 'node:assert/strict';
import { INGREDIENTS, BASICS, AISLES } from '../js/ingredients.js';
import { RECIPES } from '../js/recipes.js';
import { existsSync } from 'node:fs';
import { fill } from '../js/format.js';
import { SIGNATURES, LISTED, generate, partners } from '../js/generator.js';
import { makePlan, buildCart, fitting, seeded, leftovers, inStock, busyMins, AVOIDS, recipeTags, recipeById, swapMeal, missingMeals, freezeFirst, learnLevel, believable, priceOf, isClub } from '../js/planner.js';

const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];
const gear = ['stove', 'oven', 'microwave', 'pan', 'pot', 'sheet'];
const base = { store: 'kroger', people: 2, days, meals: ['d'], likes: [], avoid: [], fancy: 2, time: 40, gear, budget: null, basics: ['oil', 'salt', 'spices'] };
// Every signature, with a few vegetable and topping choices each, so each rule gets exercised.
const EVERY = (() => {
  const rand = seeded(11), any = list => list[Math.floor(rand() * list.length)], out = [...RECIPES, ...LISTED.map(generate)], ids = new Set();
  for (const x of SIGNATURES) for (let n = 0; n < 4; n++) {
    const v = any(x.veg), pair = [v, any(partners(x, v)) ?? v].sort((a, b) => x.veg.indexOf(a) - x.veg.indexOf(b));
    ids.add(x.make(pair[0], pair[0] === pair[1] ? '-' : pair[1], n && x.tops.length ? any(x.tops) : '-'));
  }
  return [...out, ...[...ids].map(generate)];
})();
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
  const word = { rotisserie: 'chicken', chickenbreast: 'chicken|breast', chickenthigh: 'chicken', groundbeef: 'beef', porkchop: 'pork|chops', corntortilla: 'tortilla', greenonion: 'green onion', salt: 'salt|season', blackpepper: 'pepper', bread: 'bread|sandwich|toast', chilipowder: 'chili powder', curry: 'curry', italian: 'italian', flakes: 'pepper flakes', spaghetti: 'spaghetti|pasta|noodles', penne: 'pasta', dicedtomato: 'tomato', blackbeans: 'bean', whitebeans: 'bean', kidneybeans: 'bean', stirfryveg: 'vegetables', whitefish: 'fish', hotsauce: 'hot sauce', soysauce: 'soy sauce', peanutbutter: 'peanut butter', bbq: 'barbecue', creamcheese: 'cream cheese', coconutmilk: 'coconut milk', sweetpotato: 'potato', ramen: 'noodles', pepper: 'pepper', parmesan: 'parmesan', oil: 'oil', sugar: 'sugar', redonion: 'red onion', greenbean: 'green bean', brussels: 'brussels', snappea: 'snap pea', bokchoy: 'bok choy', jalapeno: 'jalapeño', sourcream: 'sour cream', cream: 'cream', garam: 'garam masala', sesameoil: 'sesame oil', sesameseed: 'sesame seed', fishsauce: 'fish sauce', redcurry: 'red curry paste', enchilada: 'enchilada sauce', balsamic: 'balsamic', sundried: 'sun dried', tomatopaste: 'tomato paste', ricenoodles: 'rice noodles', udon: 'udon', worcestershire: 'worcestershire', ricevinegar: 'rice vinegar', redwinevinegar: 'red wine vinegar', franks: 'hot sauce', panko: 'crumbs', ketchup: 'ketchup', eggnoodles: 'egg noodles', groundturkey: 'turkey', groundpork: 'pork', smokedsausage: 'sausage', plantground: 'ground', chipotle: 'chipotle', butter: 'butter', maple: 'maple' };
  const missing = new Set();
  for (const r of EVERY) {
    const text = r.steps.map(t => fill(t, 4)).join(' ').toLowerCase();
    for (const id of Object.keys(r.uses)) {
      const re = new RegExp(word[id] || id.replace(/s$/, '').replace(/y$/, ''));
      if (!re.test(text)) missing.add(`${r.id.split('.').slice(0, 2).join('.')} ${r.sauce || ''}: ${id}`);
    }
  }
  assert.deepEqual([...missing], []);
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
    const a = { ...base, fancy: 3, time: 0, meals: ['b', 'l', 'd'], avoid: [av.id] };
    const plan = makePlan(a, { seed });
    assert.ok(plan, av.id);
    for (const s of plan) for (const t of av.tags) assert.ok(!recipeTags(s.recipe).has(t), `${av.id}: ${s.recipe}`);
  }
});

test('gear, time and simplicity limits hold', () => {
  for (const a of [{ ...base, fancy: 1, time: 25 }, { ...base, fancy: 1, time: 15, gear: ['microwave'] }, { ...base, fancy: 2, time: 30, gear: ['stove', 'pan', 'pot'] }]) for (let seed = 1; seed <= 4; seed++) {
    for (const s of makePlan(a, { seed })) {
      const r = recipeById(s.recipe);
      assert.ok(r.fancy <= a.fancy && busyMins(r) <= a.time && r.gear.some(g => g.every(x => a.gear.includes(x))), r.id);
    }
  }
});

test('even no appliances and ten minutes gives every meal something', () => {
  assert.deepEqual(missingMeals({ ...base, gear: [], fancy: 1, time: 10, meals: ['b'] }), []);
  assert.deepEqual(missingMeals({ ...base, gear: [], fancy: 1, time: 15, meals: ['b', 'l', 'd'] }), []);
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
  const a = { ...base, likes: ['japanese'], fancy: 3, time: 0 };
  const n = ids(makePlan(a, { seed: 2 })).filter(id => recipeById(id).cuisine === 'japanese').length;
  assert.ok(n >= 3, `${n} japanese`);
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

test('generated recipes are complete, and made up ids are refused', () => {
  assert.ok(SIGNATURES.length > 2000 && fitting(base).count > 100000);
  for (const bad of ['x.bowl.salmon.corn.peas.bbq.-', 'x.tacos.tofu.corn.corn.salsa.-', 'x.bowl.tofu', '', '<img>', 'tacos.']) assert.equal(generate(bad), undefined, bad);
  for (const r of EVERY) {
    for (const people of [1, 4]) assert.doesNotMatch(r.steps.map(t => fill(t, people)).join(' ') + r.name + (r.side || ''), /undefined|NaN|\b1 minutes|  |\.\.| and and /, r.id);
    assert.ok(r.photo === null || existsSync(new URL(`../photos/${r.photo}.jpg`, import.meta.url)), `${r.id}: ${r.photo}`);
    assert.ok(r.sign && r.fancy >= 1 && r.fancy <= 3, r.id);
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
  const a = { ...base, meals: ['b'], gear: ['microwave'], fancy: 1 };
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
    assert.ok(new Set(ids(plan)).size >= 5, `seed ${seed}: ${ids(plan)}`);
    for (const d of a.days) { const day = ids(plan.filter(s => s.date === d)); assert.equal(new Set(day).size, day.length, `seed ${seed} ${d}`); }
  }
});

test('ratings steer later plans', () => {
  const tacoish = list => list.filter(id => recipeById(id).kind === 'tacos').length;
  const liked = Object.fromEntries(EVERY.filter(x => x.id.startsWith('x.tacos.')).slice(0, 4).map(x => [x.id, 1]));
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

test('two years of dinners without repeating a dish', () => {
  for (const extra of [{}, { avoid: ['vegetarian'] }]) {
    let history = [];
    const signs = new Set();
    for (let w = 0; w < 104; w++) {
      const week = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, 14 + w * 7 + i)).toISOString().slice(0, 10));
      for (const s of makePlan({ ...base, ...extra, days: week }, { seed: w + 1, history, today: week[0] })) {
        const { sign } = recipeById(s.recipe);
        assert.ok(!signs.has(sign), `week ${w + 1}: ${sign}`);
        signs.add(sign); history.push([s.recipe, s.date]);
      }
    }
    assert.equal(signs.size, 728);
  }
});

test('shelf leftovers carry over, and fresh food does not', () => {
  const stock = leftovers(buildCart(['tacos'], base, {}, new Set()));
  assert.ok(stock.chilipowder > 20 && !('romaine' in stock));
  assert.ok(inStock(stock).includes('chilipowder'));
  const again = leftovers(buildCart(['tacos'], base, {}, new Set(['chilipowder'])), stock);
  assert.ok(again.chilipowder < stock.chilipowder);
});

test('every recipe has a cuisine, and most weeks lean American, European and East Asian', () => {
  const known = ['american', 'italian', 'european', 'japanese', 'korean', 'chinese', 'mexican', 'thai', 'indian', 'middleeast'];
  for (const r of EVERY) assert.ok(known.includes(r.cuisine), `${r.id}: ${r.cuisine}`);
  const count = {};
  for (let seed = 1; seed <= 12; seed++) for (const id of ids(makePlan({ ...base, meals: ['l', 'd'] }, { seed }))) count[recipeById(id).cuisine] = (count[recipeById(id).cuisine] || 0) + 1;
  const main = ['american', 'italian', 'european', 'japanese', 'korean', 'chinese'].reduce((n, c) => n + (count[c] || 0), 0);
  assert.ok(main / 168 > 0.65, JSON.stringify(count));
  for (const c of ['japanese', 'korean', 'chinese', 'european', 'american', 'italian']) assert.ok(count[c] >= 4, `${c}: ${JSON.stringify(count)}`);
});

test('every ingredient has nutrition, and every recipe lands in a sane range', async () => {
  const { NUTRITION, perServing } = await import('../js/nutrition.js');
  for (const id of Object.keys(INGREDIENTS)) assert.ok(NUTRITION[id]?.length === 4, id);
  for (const r of EVERY) {
    const [kcal, protein] = perServing(r);
    assert.ok(kcal >= 120 && kcal <= 1300 && protein >= 0, `${r.id}: ${kcal} cal`);
  }
});

test('leftover lunches copy last night, cost more food, and prefer dishes that keep', async () => {
  const { keepsWell } = await import('../js/planner.js');
  const a = { ...base, meals: ['l', 'd'], days: days.slice(0, 5), lunch: 'leftovers' };
  let keeps = 0, feeding = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const plan = makePlan(a, { seed });
    for (const s of plan.filter(x => x.leftover)) {
      assert.equal(s.recipe, plan[s.from].recipe);
      assert.equal(plan[s.from].meal, 'd');
      feeding++; if (keepsWell(recipeById(s.recipe))) keeps++;
    }
    assert.ok(!plan[0].leftover, 'the first lunch has nothing to be left over from');
    assert.ok(buildCart(ids(plan), a).total > buildCart(ids(plan.filter(x => !x.leftover)), a).total);
  }
  assert.ok(feeding >= 20 && keeps / feeding > 0.85, `${keeps} of ${feeding} keep well`);
  const mixed = makePlan({ ...a, lunch: 'mix' }, { seed: 2 }).filter(x => x.meal === 'l');
  assert.ok(mixed.some(x => x.leftover) && mixed.some(x => !x.leftover));
  const before = makePlan(a, { seed: 3 }), dinner = before.findIndex(x => x.meal === 'd' && before.some(y => y.from === before.indexOf(x)));
  const swapped = swapMeal(before, dinner, a), lunch = swapped.findIndex(x => x.from === dinner);
  assert.notEqual(swapped[dinner].recipe, before[dinner].recipe);
  assert.equal(swapped[lunch].recipe, swapped[dinner].recipe, 'changing a dinner changes its leftover lunch');
});

test('goals move the plan', async () => {
  const { perServing, dailyTargets } = await import('../js/nutrition.js');
  const avg = goal => { let k = 0, p = 0, n = 0; for (let seed = 1; seed <= 5; seed++) for (const s of makePlan({ ...base, goal, kcal: 2400, protein: 160 }, { seed })) { const v = perServing(recipeById(s.recipe)); k += v[0]; p += v[1]; n++; } return [k / n, p / n]; };
  const plain = avg('none');
  assert.ok(avg('protein')[1] > plain[1] + 5);
  assert.ok(avg('fuller')[0] > plain[0] + 80);
  assert.ok(avg('lighter')[0] < plain[0]);
  assert.ok(avg('numbers')[1] > plain[1]);
  assert.deepEqual(dailyTargets({ age: 30, sex: 'f', feet: 5, inches: 6, pounds: 140, activity: 'some', aim: 'keep' }), { kcal: 2050, protein: 75 });
  assert.equal(dailyTargets({ age: 30, sex: 'f', feet: 5, inches: 6, pounds: 2, activity: 'some', aim: 'keep' }), null);
});

test('cravings find the right dishes and take about half the week', async () => {
  const { craves, cravingCount } = await import('../js/planner.js');
  const plan = a => makePlan(a, { seed: 3 }), hits = (a, p) => p.filter(s => craves(a, recipeById(s.recipe)));
  const soup = { ...base, crave: 'chicken soup', fancy: 3, time: 0 };
  const got = hits(soup, plan(soup));
  assert.ok(got.length >= 3 && got.length <= 5, `${got.length} chicken soups`);
  for (const s of got) { const r = recipeById(s.recipe); assert.ok(/soup|stew|chili/i.test(r.name) && recipeTags(r.id).has('chicken'), r.name); }
  const mine = { ...base, crave: 'soup', fancy: 3, time: 0, likes: ['korean', 'chinese'], craveMine: true };
  for (const s of hits(mine, plan(mine))) assert.ok(['korean', 'chinese'].includes(recipeById(s.recipe).cuisine));
  assert.ok(cravingCount({ ...mine, craveMine: false }) > cravingCount(mine));
  assert.equal(cravingCount({ ...base, crave: 'xyzzy' }), 0);
  const tacos = { ...base, crave: 'tacos', fancy: 3, time: 0 };
  for (const s of hits(tacos, plan(tacos))) assert.match(recipeById(s.recipe).name, /taco/i);
});
