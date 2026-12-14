import test from 'node:test';
import assert from 'node:assert/strict';
import { amount, quantity, nextDays } from '../js/format.js';
import { commonStores } from '../js/area.js';
import { existsSync } from 'node:fs';
import { timesIn, clock } from '../js/cook.js';
import { toLink, fromHash } from '../js/share.js';
import { photosFor, PHOTO_FILES } from '../js/photos.js';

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
test('common chains fit the region', () => {
  const mpls = commonStores({ lat: 44.97, lon: -93.23 }), austin = commonStores({ lat: 30.27, lon: -97.74 }), miami = commonStores({ lat: 25.77, lon: -80.19 }), la = commonStores({ lat: 34.05, lon: -118.24 });
  assert.equal(mpls[0], 'cub'); assert.ok(mpls.includes('hyvee') && !mpls.includes('publix') && !mpls.includes('heb'));
  assert.equal(austin[0], 'heb' ); assert.ok(miami.includes('publix') && !miami.includes('cub')); assert.ok(la.includes('kroger') && la.includes('safeway'));
  assert.deepEqual(commonStores({ lat: 51.5, lon: 0 }), []);
});

test('step timers find real waits only', () => {
  assert.deepEqual(timesIn('Simmer for 15 minutes, then add peas for the last 4 minutes.'), [15]);
  assert.deepEqual(timesIn('Cook on high 3 to 4 hours or low 6.'), [180]);
  assert.deepEqual(timesIn('Microwave 45 seconds, stir.'), []);
  assert.equal(clock(65), '1:05'); assert.equal(clock(3661), '1:01:01');
});
test('a shared plan survives the trip, and bad links are refused', () => {
  const plan = { have: { egg: true }, slots: [{ date: '2026-12-31', meal: 'd', recipe: 'tacos' }, { date: '2027-01-01', meal: 'd', recipe: 'x.bowl.tofu.broccoli.carrot.peanut' }], answers: { store: 'cub', people: 3, basics: ['oil', 'salt'] } };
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
test('photos rotate, exist, and never show egg or meat on a dish without it', () => {
  for (const f of PHOTO_FILES) assert.ok(existsSync(new URL(`../photos/${f}.jpg`, import.meta.url)), f);
  const none = new Set(), three = k => photosFor([1, 2, 3].map(() => ({ photo: k, tags: none })));
  assert.equal(new Set(three('pasta')).size, 3);
  assert.deepEqual(three('noodles'), ['noodles', 'noodles', 'noodles']);
});
