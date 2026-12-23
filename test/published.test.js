import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { catalogData, sortSizes } from '../src/catalog/catalog.js';
import { catalogUrl, parseRoute } from '../src/app/routes.js';
import { selectOffers } from '../src/catalog/selectOffers.js';
import { translations } from '../src/i18n/index.js';
import { filterLabel } from '../src/catalog/format.js';
import { listings, readOffer, sources } from '../scripts/catalog.js';
import { studioProducts } from '../src/studio/products.js';

const offers = studioProducts(code => code + '.webp');
const catalog = catalogData(offers);

test('the repository and public build rely only on studio data and original assets', () => {
  for (const path of ['src/data/catalog.json', 'src/demo/images', 'src/components/brands/logos',
    'public/price-history.json', 'studio-public/price-history.json', 'studio-public/catalog.json']) {
    assert.equal(existsSync(new URL('../' + path, import.meta.url)), false, path);
  }
  const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  assert.match(main, /studioProducts/);
  assert.doesNotMatch(main, /fetch\(|catalog\.json|https?:\/\//);
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /noindex, nofollow/);
});

test('public filters, stock, model pages and search use the published records', () => {
  const { products, filters } = catalog;
  assert.equal(products.length, offers.length);
  assert.deepEqual(sortSizes(['one','40⅔','40.5','40','M','XS','40⅓']), ['XS','M','40','40⅓','40.5','40⅔','one']);
  const find = params => selectOffers(products, params, translations.bg);
  for (const [key, values] of Object.entries(filters)) {
    for (const value of values) {
      const params = { [key]: value };
      assert.deepEqual(parseRoute(catalogUrl(params), catalog).params, params);
      assert.ok(find(params).length);
      for (const t of Object.values(translations)) assert.ok(filterLabel(key, value, t));
    }
  }
  assert.ok(find({ gender: 'kids' }).every(p => p.gender === 'kids'));
  const sizeMatches = new Map(filters.size.map(size => [size, new Set(find({ size }))]));
  for (const p of offers) {
    assert.equal(parseRoute('#/product/' + p.id, catalog).product, p);
    for (const size of p.sizes) assert.ok(sizeMatches.get(size)?.has(p));
    if (p.sku) assert.ok(selectOffers([p], { q: p.sku }, translations.bg).includes(p));
  }
  assert.equal(parseRoute('#/product/unknown', catalog).page, 'missing');
});

test('ignore misleading price badges, changed prices, unavailable sizes and foreign links', () => {
  const source = sources[1];
  const list = `<div class="product-container"><a class="product-name" href="/product.html">Item</a>
    <div class="content_price"><b class="old-price">50,00 €</b><b class="price">35,00 €</b></div>
    <span class="price-percent-reduction">-30%</span><img src="/product.jpg" /></div>`;
  const [card] = listings(source, list);
  assert.throws(() => listings(source, list.replace('-30%', '-40%')), /No verified/);
  assert.throws(() => listings(source, list.replace('/product.html', 'https://example.com/product.html')), /URL/);
  const html = `<h1>Мъжка тениска NIKE TEST</h1>
    <span id="old_price_display">50,00 €</span><span id="our_price_display">35,00 €</span>
    <input id="product_page_product_id" value="10" />
    <script>var productAvailableForOrder=true;
    var combinations={"1":{"quantity":1,"price":0,"attributes_values":{"4":"M"}},"2":{"quantity":0,"price":0,"attributes_values":{"4":"L"}}};</script>`;
  const item = readOffer(source, card, html);
  assert.deepEqual(item.sizes, ['M']);
  assert.deepEqual(item.soldOut, ['L']);
  assert.equal(readOffer(source, card, html.replace('35,00', '34,00')), undefined);
  assert.equal(readOffer(source, card, html.replace('"quantity":1','"quantity":0')), undefined);
  assert.equal(readOffer(source, card, html.replace('ForOrder=true', 'ForOrder=false')), undefined);
});
