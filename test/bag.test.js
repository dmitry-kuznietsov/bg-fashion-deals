import test from 'node:test';
import assert from 'node:assert/strict';
import { change, emptyBag, limit, placeOrder, promoCode, reconcile, restoreBag, summarize } from '../src/pages/Bag/bag.js';
import { copy } from '../src/pages/Bag/copy.js';

const tee = { id: 'a', brand: 'A', model: 'Tee', sizes: ['S', 'M'], price: 19.99, image: '/tee.webp' };
const hat = { id: 'b', brand: 'B', model: 'Cap', sizes: ['one'], price: 9.95, image: '/cap.webp' };
const catalog = new Map([[tee.id, tee], [hat.id, hat]]);

test('quantities merge within a size, separate across sizes and persist without product data', () => {
  const first = change(emptyBag, tee.id, 'S', 1);
  const twoSizes = change(change(first, tee.id, 'M', 1), tee.id, 'S', 2);
  assert.deepEqual(twoSizes.lines, [
    { id: 'a', size: 'S', quantity: 3 },
    { id: 'a', size: 'M', quantity: 1 },
  ]);
  assert.equal(summarize(twoSizes, catalog).count, 4);
  assert.deepEqual(restoreBag(JSON.stringify(twoSizes)), twoSizes);
  assert.equal(change(twoSizes, tee.id, 'M', limit), twoSizes);
  assert.deepEqual(change(change(twoSizes, tee.id, 'M', -1), tee.id, 'S', -2), first);
  assert.deepEqual(change({ ...first, delivery: 'courier', promo: promoCode }, tee.id, 'S', -1), emptyBag);
});

test('POINT10 applies once to merchandise in cents, not the delivery fee', () => {
  const lines = change(change(emptyBag, tee.id, 'M', 2), hat.id, 'one', 1);
  assert.equal(summarize(lines, catalog).total, 49.93);
  const discounted = { ...lines, promo: promoCode, delivery: 'courier' };
  const totals = summarize(discounted, catalog);
  assert.equal(totals.subtotal, 49.93);
  assert.equal(totals.discount, 4.99);
  assert.equal(totals.shipping, 4.90);
  assert.equal(totals.total, 49.84);
  const halfCent = { ...change(emptyBag, hat.id, 'one', 1), promo: promoCode };
  assert.equal(summarize(halfCent, catalog).total, 8.95);
});

test('checkout rejects removed variants, uses current prices and keeps immutable order details', () => {
  const bag = change(emptyBag, tee.id, 'S', 2);
  const updated = new Map([[tee.id, { ...tee, price: 15 }]]);
  const unavailable = new Map([[tee.id, { ...tee, sizes: ['M'] }]]);
  assert.equal(placeOrder(bag, unavailable, 'cash'), undefined);
  assert.deepEqual(reconcile(bag, unavailable), emptyBag);
  assert.deepEqual(reconcile(bag, new Map()), emptyBag);
  assert.equal(placeOrder(bag, catalog, 'other'), undefined);
  const placed = placeOrder(bag, updated, 'cash');
  assert.equal(placed.lines.length, 0);
  assert.equal(placed.orders[0].total, 30);
  assert.deepEqual(placed.orders[0].items, [{ id: 'a', brand: 'A', model: 'Tee', size: 'S', quantity: 2, price: 15 }]);
  assert.equal(placeOrder(placed, catalog, 'card'), undefined);
  const second = placeOrder(change(placed, hat.id, 'one', 1), catalog, 'card');
  assert.deepEqual(second.orders.map(o => o.total), [9.95, 30]);
  assert.notEqual(second.orders[0].id, second.orders[1].id);
  assert.deepEqual(restoreBag(JSON.stringify(second)), second);
});

test('invalid browser data is ignored and all demo languages include the complete bag copy', () => {
  assert.deepEqual(restoreBag('{'), emptyBag);
  const bad = { delivery: 'bad', promo: 'fake', lines: [null, { id: 'a', size: 'S', quantity: -2 }], orders: [{}] };
  assert.deepEqual(restoreBag(JSON.stringify(bad)), emptyBag);
  for (const lang of ['en', 'bg', 'ru']) assert.deepEqual(Object.keys(copy[lang]).sort(), Object.keys(copy.en).sort());
});
