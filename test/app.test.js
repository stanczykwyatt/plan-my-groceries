import test from 'node:test';
import assert from 'node:assert/strict';
import { amount, quantity, nextDays } from '../js/format.js';
import { stateOf, regionOf, storesIn, deliveryFor } from '../js/places.js';
import { dealsNear, useSheet } from '../js/deals.js';
import { existsSync } from 'node:fs';
import { timesIn, clock } from '../js/cook.js';
import { toLink, fromHash } from '../js/share.js';
import { RECIPES } from '../js/recipes.js';
import { SIGNATURES, generate } from '../js/generator.js';

test('amounts read like a recipe', () => {
  assert.deepEqual([0.5, 1.25, 2, 0.98, 12.4, 0.12, 0.05].map(amount), ['½', '1 ¼', '2', '1', '12', '⅛', 'a little']);
  assert.equal(quantity('rice', 0.75), '¾ cup');
  assert.equal(quantity('rice', 1.5), '1 ½ cups');
  assert.equal(quantity('rice', 1.125), '1 cup');
  assert.equal(quantity('garlic', 0.4), '1 clove');
});
test('next seven days cross a year end', () => {
  const d = nextDays(new Date(2026, 11, 29));
  assert.equal(d[0], '2026-12-29'); assert.equal(d[6], '2027-01-04');
});
test('ZIP codes find the right state, region and stores', () => {
  assert.deepEqual(['55414', '10001', '78701', '90210', '00000', '5541'].map(stateOf), ['MN', 'NY', 'TX', 'CA', null, null]);
  assert.equal(regionOf('55414'), 'midwest'); assert.equal(regionOf('20001'), 'northeast'); assert.equal(regionOf('99501'), null);
  assert.ok(storesIn('55414').includes('cub') && !storesIn('55414').includes('kroger')); assert.ok(storesIn('78701').includes('heb'));
});
test('delivery fees follow memberships', () => {
  assert.equal(deliveryFor('target', 60).fee, 9.99); assert.equal(deliveryFor('target', 60, ['circle360']).fee, 0);
  assert.equal(deliveryFor('target', 20, ['circle360']).fee, null); assert.equal(deliveryFor('walmart', 60).fee, null);
  assert.equal(deliveryFor('samsclub', 60, ['samsplus']).fee, 0); assert.ok(deliveryFor('traderjoes', 60).none);
});
test('deals need a known region and a current report', () => {
  useSheet({ to: '2026-12-17', regions: { midwest: { potato: [2.4, 500], egg: [2.29, 500] } } });
  assert.deepEqual(dealsNear('55414', '2026-12-15').map(d => d.id), ['potato']);
  assert.deepEqual(dealsNear('55414', '2026-12-18'), []); assert.deepEqual(dealsNear('', '2026-12-15'), []);
});
test('step timers find real waits only', () => {
  assert.deepEqual(timesIn('Simmer for 15 minutes, then add peas for the last 4 minutes.'), [15]);
  assert.deepEqual(timesIn('Cook on high 3 to 4 hours or low 6.'), [180]);
  assert.deepEqual(timesIn('Microwave 45 seconds, stir.'), []);
  assert.equal(clock(65), '1:05'); assert.equal(clock(3661), '1:01:01');
});
test('a shared plan survives the trip, and bad links are refused', () => {
  const plan = { have: { egg: true }, slots: [{ date: '2026-12-31', meal: 'd', recipe: 'tacos' }, { date: '2027-01-01', meal: 'd', recipe: 'x.bowl.tofu.broccoli.carrot.peanut.-' }], answers: { store: 'cub', people: 3, basics: ['oil', 'salt'] } };
  const hash = link => link.slice(link.indexOf('#')), back = fromHash(hash(toLink(plan, 'https://x.test/')));
  assert.deepEqual(back.slots, plan.slots); assert.deepEqual(back.have, plan.have);
  assert.equal(back.answers.people, 3); assert.equal(back.answers.storeName, 'Cub');
  const bad = patch => fromHash(hash(toLink({ ...plan, ...patch }, '')));
  assert.equal(bad({ answers: { ...plan.answers, people: 9999 } }), null);
  assert.equal(bad({ answers: { ...plan.answers, store: 'evil' } }), null);
  assert.equal(bad({ slots: [{ date: '2026-13-45', meal: 'd', recipe: 'tacos' }] }), null);
  assert.equal(bad({ slots: [{ date: '2026-12-31', meal: 'd', recipe: '<img>' }] }), null);
  assert.equal(fromHash('#s=notarealplanatall'), null);
});
test('photos exist, and dishes without a true match get none', () => {
  const used = new Set([...RECIPES.map(r => r.photo), ...SIGNATURES.map(x => generate(x.make(x.veg[0], '-', '-')).photo)].filter(Boolean));
  for (const f of used) assert.ok(existsSync(new URL(`../photos/${f}.jpg`, import.meta.url)), f);
  assert.equal(RECIPES.find(r => r.id === 'meatballsub').photo, null);
  const kind = k => generate(SIGNATURES.find(x => x.kind === k).make(SIGNATURES.find(x => x.kind === k).veg[0], '-', '-')).photo;
  assert.equal(kind('lettucewraps'), 'lettucewraps'); assert.equal(kind('katsu'), 'katsu'); assert.equal(kind('flatbread'), null); assert.equal(kind('bibimbap'), 'bibimbap');
});

test('calendar, spreadsheet and Health link come out well formed', async () => {
  const { calendar, spreadsheet, healthLink } = await import('../js/exports.js');
  const meals = [
    { date: '2026-12-31', meal: 'd', name: 'Teriyaki chicken, with rice; extra', mins: 30, leftover: false, note: 'Freeze it.', items: ['1 lb chicken'], steps: ['Cook it, then rest.'], nutrition: [520, 38, 60, 18] },
    { date: '2027-01-01', meal: 'l', name: 'Leftover teriyaki chicken', mins: 30, leftover: true, note: '', items: [], steps: ['Reheat.'], nutrition: [520, 38, 60, 18] },
    { date: '2027-01-01', meal: 'b', name: 'Oatmeal "deluxe"', mins: 8, leftover: false, note: '', items: [], steps: ['Stir.'], nutrition: [300, 10, 54, 5] },
  ];
  const ics = calendar({ meals, shop: { date: '2026-12-31', store: 'Cub', list: 'Chicken, 1 lb\nRice' } }, new Date('2026-12-30T12:00:00Z'));
  const lines = ics.split('\r\n');
  assert.equal(lines[0], 'BEGIN:VCALENDAR'); assert.equal(lines.at(-2), 'END:VCALENDAR');
  assert.equal(lines.filter(l => l === 'BEGIN:VEVENT').length, 4);
  for (const l of lines) assert.ok(new TextEncoder().encode(l).length <= 75, l);
  assert.ok(ics.includes('DTSTART:20261231T183000') && ics.includes('DTEND:20261231T190000'), 'dinner starts cooking 30 minutes before 7');
  assert.ok(ics.includes('DTSTART:20270101T115000'), 'leftovers take 10 minutes');
  assert.ok(ics.replace(/\r\n /g, '').includes(String.raw`Teriyaki chicken\, with rice\; extra`));
  const csv = spreadsheet(meals).split('\r\n');
  assert.equal(csv[0], 'Date,Meal,Food,Calories,Protein (g),Carbs (g),Fat (g)');
  assert.equal(csv[1], '2026-12-31,Dinner,"Teriyaki chicken, with rice; extra",520,38,60,18');
  assert.equal(csv[3], '2027-01-01,Breakfast,"Oatmeal ""deluxe""",300,10,54,5');
  const link = healthLink('A | B', [520, 38, 60, 18]);
  assert.ok(link.startsWith('shortcuts://run-shortcut?name=Log%20Meal%20to%20Health&input=text&text='));
  assert.equal(decodeURIComponent(link.split('text=')[1]), '520|38|60|18|A   B');
});
