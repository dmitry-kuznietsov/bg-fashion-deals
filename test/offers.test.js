import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogUrl, parseRoute, productUrl } from '../src/app/routes.js';
import { studioProducts } from '../src/studio/products.js';
import { catalogData } from '../src/catalog/catalog.js';
import { selectOffers } from '../src/catalog/selectOffers.js';
import { priceLabel } from '../src/catalog/format.js';
import { translations, languages } from '../src/i18n/index.js';

const products = studioProducts(code => code);
const find = (params, lang = 'bg') => selectOffers(products, params, translations[lang]);

test('each language supplies the same keys with non-empty copy', () => {
  const keys = Object.keys(translations.bg).sort();
  for (const lang of languages) {
    assert.deepEqual(Object.keys(translations[lang]).sort(), keys, lang);
    for (const key of keys) assert.ok(translations[lang][key]?.trim(), lang + '.' + key);
  }
});

test('each demo notice explains images, sample discounts and no real transactions', () => {
  for (const [lang, words] of Object.entries({
    bg: [/изкуствен интелект/i, /отстъпки/i, /плащания не са възможни/i],
    ru: [/искусственного интеллекта/i, /скидки/i, /платежи недоступны/i],
    en: [/artificial intelligence/i, /discounts/i, /payments are unavailable/i],
  })) {
    for (const word of words) assert.match(translations[lang].demoInfo, word);
    assert.ok(translations[lang].demoImages && translations[lang].demoDetails);
  }
});

test('filter state survives URLs including spaces, non-Latin characters and shoe sizes', () => {
  const params = { brand: 'DP Line 01', category: 'shoes', sort: 'lowest', size: '41⅓', q: 'обувки & обувь' };
  const catalog = catalogData([{ ...products[0], sizes: ['41⅓'] }]);
  assert.deepEqual(parseRoute(catalogUrl(params, true), catalog), { page: 'saved', params });
  assert.deepEqual(parseRoute(catalogUrl(params), catalog), { page: 'catalog', params });
  assert.equal(parseRoute(productUrl('dp-001', '41⅓'), catalog).size, '41⅓');
  assert.equal(parseRoute('#/product/unknown', catalog).page, 'missing');
  assert.deepEqual(parseRoute('#/catalog?size=unknown&sort=none', catalog).params, {});
});

test('search handles accents, punctuation, brand, model, store and translated categories', () => {
  for (const q of ['nuvera', 'nuvéra', 'Nuvéra Rue']) assert.equal(find({ q })[0].id, 'dp-022');
  for (const q of ['DP-001', 'Drift02', 'обувки drift', 'Deal point drift']) assert.equal(find({ q })[0].id, 'dp-001');
  assert.equal(find({ q: 'кроссовки Drift' }, 'ru')[0].id, 'dp-001');
  assert.deepEqual(find({ q: 'обувь' }, 'ru'), find({ q: 'shoes' }, 'en'));
  assert.equal(find({ q: 'no-such-product' }).length, 0);
});

test('combine filters and exclude unavailable sizes', () => {
  const params = { gender: 'women', brand: 'DP Line 01', category: 'shoes', store: 'DealPoint', discount: '40' };
  const contains = changes => find({ ...params, ...changes }).includes(products[0]);
  assert.ok(contains({ size: '42' }));
  assert.ok(!contains({ size: products[0].soldOut[0] }));
  assert.ok(!contains({ discount: '50' }));
  assert.ok(find({gender: 'men'}).every(p => p.gender !== 'women'));
  assert.ok(find({gender: 'women'}).every(p => p.gender !== 'men'));
  assert.ok(find({gender: 'women'}).some(p => p.gender === 'unisex'));
});

test('stable sorting, saved subset and currency display', () => {
  assert.equal(find({ sort: 'lowest' })[0].price, Math.min(...products.map(p => p.price)));
  assert.equal(find({ sort: 'highest' })[0].price, Math.max(...products.map(p => p.price)));
  assert.equal(find({ sort: 'biggest' })[0].discount, 60);
  assert.equal(find({ sort: 'latest' })[0].id, 'dp-001');
  assert.equal(selectOffers(products.slice(0, 2), {discount: '45'}, translations.en).length, 1);
  assert.equal(priceLabel(89.99, 'bg'), '89,99 €');
  assert.equal(priceLabel(108, 'en'), '108 €');
});
