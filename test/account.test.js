import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEdit, applyEdit, restoreEdits } from '../src/pages/Account/inventory.js';
import { copy } from '../src/pages/Account/copy.js';
import { priceTrend } from '../src/catalog/prices.js';

const shoe = {
  id: 'one', model: 'Pilot', brand: 'A', price: 89, oldPrice: 120, sizes: ['40', '42'],
  soldOut: ['41'], history: [[1, 10000], [2, 8900]], image: 'shoe.webp',
};

test('editing price, sizes and name changes the last price point, preserving the original catalogue', () => {
  const { edit } = makeEdit(shoe, { ...shoe, price: '59,99', sizes: ['41', '42'], model: '  Pilot II ' });
  const result = applyEdit(shoe, edit);
  assert.equal(result.price, 59.99);
  assert.equal(result.model, 'Pilot II');
  assert.equal(result.discount, 50);
  assert.deepEqual(result.soldOut, ['40']);
  assert.deepEqual(result.history, [[1, 10000], [2, 5999]]);
  assert.equal(priceTrend(result.history, result.price, 3).min, result.price);
  assert.deepEqual(shoe.history, [[1, 10000], [2, 8900]]);
  assert.deepEqual(shoe.soldOut, ['41']);
  assert.deepEqual(makeEdit(shoe, { ...shoe, sizes: ['42', '40'] }).edit, {});
});

test('reject invalid model, price, discount or stock with translated guidance', () => {
  for (const change of [{ model: '  ' }, { price: 0 }, { price: '1.999' }, { price: '1e1' },
    { price: '120' }, { oldPrice: 89.01 }, { sizes: [] }, { sizes: ['XXL'] }]) {
    const { error } = makeEdit(shoe, { ...shoe, ...change });
    for (const lang of ['ru', 'bg', 'en']) assert.ok(copy[lang][error]);
  }
});

test('saved edits cannot add products, change photos or hide the entire catalogue', () => {
  const second = { ...shoe, id: 'two' };
  const raw = JSON.stringify({ one: { hidden: true, image: 'outside', brand: 'X', price: 75 },
    two: { hidden: true }, extra: { model: 'Other' } });
  assert.deepEqual(restoreEdits(raw, [shoe, second]), { one: { price: 75 }, two: { hidden: true } });
  assert.deepEqual(restoreEdits('invalid', [shoe]), {});
  assert.deepEqual(restoreEdits('{"one":{"price":-1}}', [shoe]), {});
  assert.deepEqual(restoreEdits('{"one":{"hidden":true}}', [shoe]), {});
});
