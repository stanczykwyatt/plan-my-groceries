import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INGREDIENTS } from '../js/ingredients.js';

const sheet = JSON.parse(readFileSync(new URL('../data/deals.json', import.meta.url)));

test('the deal sheet is complete, and every price is believable', () => {
  assert.match(sheet.to, /^\d{4}-\d\d-\d\d$/);
  assert.ok(sheet.from < sheet.to);
  assert.equal(Object.keys(sheet.regions).length, 6);
  for (const [region, prices] of Object.entries(sheet.regions)) {
    assert.ok(Object.keys(prices).length >= 8, region);
    for (const [id, [price, ads]] of Object.entries(prices)) {
      assert.ok(INGREDIENTS[id], id);
      assert.ok(ads >= 100 && price > INGREDIENTS[id].price * 0.2 && price < INGREDIENTS[id].price * 3, `${region} ${id} ${price}`);
    }
  }
});
