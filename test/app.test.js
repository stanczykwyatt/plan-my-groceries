import test from 'node:test';
import assert from 'node:assert/strict';
import { amount, quantity, nextDays } from '../js/format.js';
import { commonStores } from '../js/area.js';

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
