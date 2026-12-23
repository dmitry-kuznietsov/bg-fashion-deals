import test from 'node:test';
import assert from 'node:assert/strict';
import { activeHistory, priceArchive, publicOffers } from '../scripts/history.js';
import { sources } from '../scripts/catalog.js';
import { day, priceTrend, shopDate } from '../src/catalog/prices.js';
import { catalogUrl, parseRoute } from '../src/app/routes.js';
import { selectOffers } from '../src/catalog/selectOffers.js';

const now = Date.parse('2026-07-22T12:00Z');
const hour = day / 24;
const stamp = time => new Date(time).toISOString();
function batch(time, price, changes = {}) {
  return { checkedAt: stamp(now), checks: { Store: stamp(time) },
    offers: [{ id: 'ss-1', sku: 'sku-01', store: 'Store', url: '/model', price, oldPrice: 199, ...changes }] };
}

test('first checks and unchanging price pairs do not imply a drop from the retailer reference', () => {
  const first = batch(now - day, 49.99);
  const latest = batch(now, 49.99, { oldPrice: 129, sizeChecks: { S: now } });
  const archived = priceArchive([first, latest], {}, now);
  const reloaded = priceArchive([latest, latest], JSON.parse(JSON.stringify(archived)), now);
  assert.deepEqual(reloaded, archived);
  const [item] = publicOffers(latest, reloaded);
  assert.equal(item.sizeChecks, undefined);
  assert.deepEqual(item.history, [[now - day, 4999], [now, 4999]]);
  for (const series of [item.history, item.history.slice(1)]) {
    const trend = priceTrend(series, 49.99, now);
    assert.deepEqual(trend, { points: series, min: 49.99, dropped: false, best: false, today: false });
  }
});

test('same-day lows, repeat checks, price recovery and a 30-day cutoff use actual observation times', () => {
  const snapshots = [
    batch(now - 31 * day, 7), batch(now - 26 * day, 90), batch(now - day, 65),
    batch(now - 4 * hour, 55), batch(now - 2 * hour, 55), batch(now, 55),
  ];
  const archive = priceArchive(snapshots, {}, now);
  const [item] = publicOffers(snapshots.at(-1), archive);
  const trend = priceTrend(item.history, item.price, now);
  assert.deepEqual(trend.points.map(([, p]) => p), [9000, 6500, 5500, 5500]);
  assert.ok(trend.today && trend.dropped && trend.best);
  assert.equal(trend.min, 55);
  const tomorrow = priceTrend(item.history, item.price, now + 11 * hour);
  assert.ok(tomorrow.dropped && !tomorrow.today);
  assert.equal(priceTrend(item.history, item.price, now + 25 * hour).dropped, false);
  const rebounded = priceTrend([...item.history, [now + hour, 7000]], 70, now + hour);
  assert.equal(rebounded.min, 55);
  assert.ok(!rebounded.best && !rebounded.dropped && !rebounded.today);
  assert.equal(priceTrend(item.history, 10, now), undefined);
  assert.equal(priceTrend(item.history, 55, now + 31 * day), undefined);
});

test('Sofia midnight includes daylight saving and excludes a dip still above yesterday’s price', () => {
  assert.equal(shopDate(Date.parse('2026-07-21T21:00Z')), '2026-07-22');
  assert.equal(shopDate(Date.parse('2026-12-21T21:00Z')), '2026-12-21');
  const points = [[now - day, 800], [now - hour, 1200], [now, 1000]];
  const trend = priceTrend(points, 10, now);
  assert.equal(trend.today, false);
  assert.equal(trend.best, false);
  assert.equal(trend.dropped, true);
});

test('missing offers retain independent observations and changing SKU starts a new timeline', () => {
  const first = batch(now - day, 95);
  const other = batch(now, 49, { sku: 'sku-02' });
  const empty = { offers: [] };
  const old = priceArchive([first, empty], {}, now);
  const archive = priceArchive([other], old, now);
  assert.equal(Object.keys(archive).length, 2);
  assert.deepEqual(publicOffers(other, archive)[0].history, [[now, 4900]]);
  assert.deepEqual(publicOffers(first, archive)[0].history, [[now - day, 9500]]);
  assert.deepEqual(priceArchive([empty], archive, now + day * 31), {});
});

test('paused sellers stay out of collection and restored price history', () => {
  const stores = ['Sport Vision', 'Buzz', 'Absolute Teamsport'];
  const cached = stores.map(store => batch(now, 49, { store }));
  const restored = priceArchive(cached, {}, now);
  const archive = activeHistory(priceArchive(cached, restored, now), sources);
  assert.deepEqual(Object.keys(archive).map(key => JSON.parse(key)[0]), ['Absolute Teamsport']);
  assert.ok(!sources.some(s => s.prefix === 'sv' || s.prefix === 'bz'));
});

test('today is shareable, includes only real reductions and combines with sizes and sorting', () => {
  const products = [
    { trend: { today: true }, price: 35, sizes: ['41'] }, { price: 4, sizes: ['41'] },
    { trend: { today: false }, price: 14, sizes: ['41'] },
    { trend: { today: true }, price: 12, sizes: ['41'] },
    { trend: { today: true }, price: 10, sizes: ['42'] },
  ];
  const params = { reduced: 'today', size: '41', sort: 'lowest' };
  const route = parseRoute(catalogUrl(params), { products, filters: { size: ['41', '42'] } });
  assert.deepEqual(route.params, params);
  assert.deepEqual(selectOffers(products, route.params).map(p => p.price), [12, 35]);
});
