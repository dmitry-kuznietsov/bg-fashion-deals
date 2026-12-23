import test from 'node:test';
import assert from 'node:assert/strict';
import { listings, readOffer, sources } from '../scripts/catalog.js';
import { buildSnapshot, validateStore } from '../scripts/snapshot.js';

const fashion = sources.find(s => s.store === 'FashionHouse');
const daphne = sources.find(s => s.store === 'Daphne');

const prices = `<div class="price__sale"><s class="price-item--regular">€50,00</s>
  <span class="price-item--sale">€30,00</span></div>`;
const list = `<div class="product-card-wrapper">
  <div class="card__heading"><a id="card-501" href="/products/test-product">Blouse</a></div>
  <div class="card__media"><img src="//fashion-house.bg/cdn/shop/files/a.jpg?v=1" /></div>
  ` + prices + '</div>';
const fashionCard = listings(fashion, list)[0];
const variant = { price: 3000, compare_at_price: 5000, option1: 'S', available: true,
  featured_image: { src: '//fashion-house.bg/cdn/shop/files/s.jpg?v=1' } };
function fashionOffer(variants) {
  return readOffer(fashion, fashionCard, `<h1>Блуза Test</h1><input name="product-id" value="501">
    ` + prices + `<variant-radios><legend>Размер</legend><legend>Цвят</legend>
      <script type="application/json">` + JSON.stringify(variants) + '</script></variant-radios>');
}

const daphneCard = listings(daphne, `<div class="item"><a href="/dress">
  <div class="item-info" id="402"></div><img class="base-img" src="/image/cache/catalog/product_402/a.jpg">
  <div class="product-price"><span class="old-price">60.00 €</span><span class="new-price">30.00 €</span></div>
  <span class="discounted-percentage">-50%</span></a></div>`)[0];
const dress = `<h1>Рокля Blue</h1><input name="product_id" value="402">
  <div id="product"><div class="product-id"><span>100X_3</span></div>
  <img id="idimg" src="https://daphne.bg/image/cache/catalog/product_402/a.jpg">
  <span class="old-price price-inside">60.00 €</span><span class="price price-inside">30.00 €</span>
  <div class="size-form"><select><option data-text="36" data-quantity="1"></option>
    <option data-text="38" data-quantity="0"></option>
    <option data-text="40" data-quantity="4" disabled></option></select></div></div>`;
const top = fashionOffer([variant]);
const daphneItem = readOffer(daphne, daphneCard, dress);

test('FashionHouse checks price pairs, product identity, stock and images for the available colours', () => {
  const sold = { ...variant, option1: 'M', available: false, featured_image: { src: '/cdn/shop/files/m.jpg' } };
  const differentPrice = { ...variant, option1: 'L', price: 3500 };
  const item = fashionOffer([sold, variant, differentPrice, { ...variant, option1: 'С' }]);
  assert.equal(item.id, 'fh-501');
  assert.deepEqual(item.sizes, ['S']);
  assert.deepEqual(item.soldOut, ['M']);
  assert.match(item.image, /\/s\.jpg\?v=1&width=533$/);
  assert.equal(fashionOffer([sold, differentPrice]), undefined);
  assert.throws(() => listings(fashion, list.replace('/products/', 'https://other.invalid/products/')), /URL/);
  assert.throws(() => validateStore(fashion, [{ ...item, image: item.image + '&tracking=1' }]), /URL/);
});

test('Daphne requires the listed ID, EUR prices and enabled options with positive stock', () => {
  assert.equal(daphneItem.id, 'dp-402');
  assert.deepEqual(daphneItem.sizes, ['36']);
  for (const html of [dress.replace('402', '403'), dress.replace('30.00', '31.00'),
    dress.replace('60.00 €', '60.00 лв.'), dress.replace('quantity="1"', 'quantity="0"')]) {
    assert.equal(readOffer(daphne, daphneCard, html), undefined);
  }
});

const now = Date.parse('2026-01-03T00:00:00Z');
const ago = hours => new Date(now - hours * 3600000).toISOString();
const previous = [{ checkedAt: ago(12), checks: { FashionHouse: ago(12), Daphne: ago(8) }, offers: [top, daphneItem] }];
const shops = [fashion, daphne];

test('one offline shop keeps its actual check time while other shops replace sold-out items', async () => {
  const next = { ...top, id: 'fh-601', url: fashion.url.split('/collections')[0] + '/products/new' };
  const load = async s => {
    if (s === daphne) throw new Error('offline');
    return [next];
  };
  const { snapshot, report } = await buildSnapshot({ sources: shops, previous, load, now });
  assert.deepEqual(snapshot.offers, [next, daphneItem]);
  assert.deepEqual(snapshot.checks, { FashionHouse: ago(0), Daphne: ago(8) });
  assert.equal(snapshot.checkedAt, ago(8));
  assert.deepEqual(report.map(row => row.status), ['verified', 'cached']);
  const expired = await buildSnapshot({ sources: shops, previous, load, now: now + 16 * 3600000 });
  assert.deepEqual(expired.snapshot.offers, [next]);
  assert.equal(expired.report[1].status, 'omitted');
});

test('a code push can reuse the latest cache and broken batches cannot advance timestamps', async () => {
  let calls = 0;
  const load = async () => { calls++; return [top, top]; };
  const recent = { checkedAt: ago(1), offers: [top, daphneItem] };
  const result = await buildSnapshot({ sources: shops, previous: [...previous, recent], load, now, reuseRecent: true });
  assert.equal(calls, 0);
  assert.equal(result.snapshot.checkedAt, ago(1));
  const failed = await buildSnapshot({ sources: shops, previous, load, now });
  assert.equal(calls, 2);
  assert.deepEqual(failed.snapshot.checks, previous[0].checks);
  assert.ok(failed.report.every(row => row.status === 'cached'));
});
