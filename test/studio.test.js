import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { studioProducts } from '../src/studio/products.js';
import { catalogData, brandDirectory } from '../src/catalog/catalog.js';
import { department, itemCategory } from '../src/catalog/categories.js';
import { priceTrend } from '../src/catalog/prices.js';
import { selectOffers } from '../src/catalog/selectOffers.js';
import { translations } from '../src/i18n/index.js';
import { parseRoute, catalogUrl, productUrl } from '../src/app/routes.js';

const now = Date.UTC(2026, 11, 23, 12);
const items = studioProducts(code => code + '.webp', now);
const catalog = catalogData(items);

test('studio collection has separate local packshots, SKUs and stable product URLs', () => {
  assert.equal(items.length, 108);
  assert.equal(brandDirectory(catalog).length, 8);
  assert.deepEqual(catalog.filters.store, ['DealPoint']);
  assert.doesNotMatch(JSON.stringify(items), /https?:\/\//i);
  assert.throws(() => studioProducts(() => undefined, now), /Missing product image/);
  const photos = new Set();
  for (const p of items) {
    assert.equal(p.id, p.sku.toLowerCase());
    assert.equal(p.image, p.id.slice(3) + '.webp');
    assert.deepEqual(p.gallery, [p.image]);
    const file = readFileSync(new URL('../src/studio/photos/' + p.image, import.meta.url));
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
    photos.add(file.toString('base64'));
    assert.equal(parseRoute(productUrl(p.id), catalog).product, p);
  }
  assert.equal(photos.size, items.length);
});

test('studio prices, 30-day charts, available sizes and translated categories are consistent', () => {
  const withTrends = items.map(p => ({ ...p, trend: priceTrend(p.history, p.price, now) }));
  for (const p of withTrends) {
    assert.ok(p.brand && p.model && p.price > 0 && p.oldPrice > p.price);
    assert.equal(p.discount, Math.round(100 * (p.oldPrice - p.price) / p.oldPrice));
    assert.equal(p.trend.points.length, 7);
    assert.ok(p.trend.min > 0 && p.trend.min <= p.price);
    assert.ok(p.sizes.length && p.sizes.every(size => !p.soldOut.includes(size)));
    for (const t of Object.values(translations)) {
      for (const k of [p.gender, p.color, department(p.category), itemCategory(p.category)]) {
        assert.ok(t[k], p.sku + ' missing translation for ' + k);
      }
    }
  }
  assert.ok(selectOffers(withTrends, { reduced: 'today' }).length >= 4);
  assert.ok(selectOffers(items, { discount: '50' }).length >= 4);
});

test('localized demo search, size filters, sorting and shopping routes work without remote data', () => {
  const params = { gender: 'men', category: 'sneakers', size: '42', sort: 'lowest' };
  const route = parseRoute(catalogUrl(params), catalog);
  assert.deepEqual(route.params, params);
  for (const t of Object.values(translations)) {
    const results = selectOffers(items, { ...route.params, q: t.sneakers }, t);
    assert.ok(results.length > 1);
    assert.ok(results.every((p, i) => p.sizes.includes('42') && (!i || p.price >= results[i-1].price)));
    assert.deepEqual(selectOffers(items, { q: 'DP-001' }, t), [items[0]]);
  }
  for (const page of ['bag', 'checkout', 'account', 'admin']) {
    assert.equal(parseRoute('#/' + page, catalog).page, page);
  }
});
