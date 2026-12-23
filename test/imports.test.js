import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, scanListings, sources } from '../scripts/catalog.js';
import { pumaSizes, sportSizes } from '../scripts/variants.js';
import { puma, pumaPage } from '../scripts/stores/puma.js';
import { buildSnapshot, validateStore } from '../scripts/snapshot.js';
import { selectOffers } from '../src/catalog/selectOffers.js';

const sports = sources.find(s => s.prefix === 'ss');
const card = (i, label = 'Available') => `<div class="product-container">
  <a class="product-name" href="/shoes/` + i + `-shoe.html">Дамски маратонки ADIDAS RUN</a>
  <div class="content_price"><b class="old-price">60,00 €</b><b class="price">45,00 €</b></div>
  <span class="price-percent-reduction">-25%</span><img src="/shoe.jpg" />
  <a class="add_to_compare" data-id-product="` + i + `"></a>
  <span class="availability">` + label + `</span></div>`;
const next = i => '<link rel="next" href="/prices-drop?p=' + i + '">';

test('pagination goes past 24, deduplicates, stops on identical pages and rejects unrelated next links', async () => {
  const first = Array.from({ length: 25 }, (_, i) => card(i)).join('');
  const pages = [first + next(2), card(24) + card(25) + next(3), card(25) + next(4)];
  const offers = await scanListings(sports, url => pages[Number(new URL(url).searchParams.get('p') || 1) - 1]);
  assert.equal(offers.length, 26);
  assert.equal(offers.at(-1).summary.brand, 'adidas');
  assert.equal(offers.at(-1).summary.gender, 'women');
  const [unavailable] = await scanListings(sports, () => card(1, 'Out of stock'));
  assert.equal(unavailable.summary, undefined);
  for (const link of [next(3), next(2).replace('/prices', 'https://other.invalid/prices')]) {
    await assert.rejects(() => scanListings(sports, () => card(1) + link), /Unexpected next page/);
  }
});

test('listing-only items never match a specific size and size confirmations expire independently', async () => {
  const now = 21600000 * 10;
  const html = Array.from({ length: 151 }, (_, i) => card(i)).join('');
  const read = url => url === sports.url ? html : null;
  const [item] = await collect(sports, read, undefined, now);
  validateStore(sports, [item]);
  assert.deepEqual(selectOffers([item], { size: '40' }), []);
  assert.throws(() => validateStore(sports, [{ ...item, stock: undefined }]));
  const cached = { ...item, sizes: ['40'], stock: undefined, sizesAt: new Date(now - 3600000).toISOString() };
  const lookup = async offer => (await collect(sports, read, { items: [offer] }, now))[0].sizes;
  assert.deepEqual(await lookup(cached), ['40']);
  assert.deepEqual(await lookup({ ...cached, price: 44 }), []);
  assert.deepEqual(await lookup({ ...cached, sizesAt: new Date(now - 86400000).toISOString() }), []);
});

function pumaHtml(overrides = {}, filtered) {
  const url = 'https://eu.puma.com/bg/en/pd/test-shoe/123456?swatch=01';
  const image = 'https://images.puma.com/image/upload/w_2000,h_2000/global/123456/01/shoe.png';
  const id = '123456_01';
  const variantProduct = { id, name: 'Test Shoe', orderable: true, productPrice: { salePrice: 42, price: 60 }, ...overrides };
  const masterProduct = { brand: 'PUMA', productDivision: 'Footwear', orderable: true };
  const items = [{ id, productSearchHit: { masterProduct, variantProduct } }];
  const results = { currentSet: 1, totalItems: 1, viewSize: 24, startIndex: 0 };
  const facets = [{ filters: [{ on: 'size_facet', selected: false, filterSection: [{ link: [{ name: '42' }] }] }] }];
  const data = JSON.stringify({ searchProducts: { facets, itemsSection: { results, items } } });
  const urqlState = { hit: { data } };
  if (filtered) {
    facets[0].filters[0].selected = true;
    results.urlParams = new URLSearchParams({ fh_location: '//test/size_facet>{' + filtered + '}' }).toString();
    urqlState.size = { data: JSON.stringify({ searchProducts: { facets, itemsSection: { results, items } } }) };
  }
  const state = JSON.stringify({ props: { urqlState } });
  const offers = { priceCurrency: 'EUR', availability: 'https://schema.org/InStock', price: 42 };
  const ld = JSON.stringify({ itemListElement: [{ item: { url, image, offers } }] });
  return '<script id="__NEXT_DATA__">' + state + '</script><script type="application/ld+json">' + ld +
    '</script><li data-product-id="' + id + '"><a data-test-id="product-list-item-link" href="' + url + '"></a>' +
    '<span data-test-id="sale-price">42,00 €</span><span data-test-id="price">60,00 €</span>' +
    '<span data-test-id="rrp-text">RRP:</span></li>';
}

test('PUMA checks matching public prices, available colour and origin, and merges shared colours', async () => {
  const html = pumaHtml();
  const result = await collect(puma, () => html);
  validateStore(puma, result);
  assert.equal(result.length, 1);
  assert.equal(result[0].gender, 'unisex');
  assert.equal(result[0].reference, 'rrp');
  assert.equal(result[0].discount, 30);
  assert.equal(result[0].id, 'pu-123456-01');
  assert.throws(() => validateStore(puma, [{ ...result[0], sku: '123456_03' }]));
  for (const bad of [pumaHtml({ isAppExclusive: true }), pumaHtml({ orderable: false }),
    html.replace('InStock', 'OutOfStock'), html.replace('EUR', 'GBP'), html.replace('42,00', '41,00'),
    html.replace('images.puma.com', 'other.invalid')]) {
    assert.equal(pumaPage(bad, 'women', 1).offers.length, 0);
  }
  assert.throws(() => pumaPage(html, 'men', 2), /Unexpected PUMA page/);
});

test('interrupted imports stop on access errors and only retain verified items', async () => {
  let calls = 0;
  const load = source => collect(source, () => {
    if (++calls === 2) throw new Error('HTTP 403');
    return pumaHtml();
  });
  const { snapshot, report } = await buildSnapshot({ sources: [puma], load });
  assert.equal(calls, 2);
  assert.equal(report[0].status, 'partial');
  assert.equal(snapshot.offers.length, 1);
  assert.match(report[0].error, /403/);
});

test('PUMA size confirmations require the selected filter, exact variant and price, then expire', async () => {
  const page = pumaHtml();
  const filtered = pumaHtml({}, '42');
  const now = 86400000 * 10;
  const [offer] = pumaPage(page, 'men', 1).offers;
  const run = async (result, prior, time = now, item = offer) => {
    const [updated] = await pumaSizes(puma, [item], url => url.includes('?') ? result : page,
      prior && { items: [prior] }, time, false);
    return updated;
  };
  const confirmed = await run(filtered);
  assert.deepEqual(confirmed.sizes, ['42']);
  assert.deepEqual((await run(page)).sizes, []);
  assert.deepEqual((await run(pumaHtml({}, '43'))).sizes, []);
  assert.deepEqual((await run(filtered, null, now, { ...offer, price: 39 })).sizes, []);
  assert.deepEqual((await run(filtered, null, now, { ...offer, sku: '123456_02' })).sizes, []);
  assert.deepEqual((await run(page, confirmed, now + 3600000)).sizes, ['42']);
  assert.deepEqual((await run(page, confirmed, now + 86400000)).sizes, []);
  assert.deepEqual((await run(filtered.replace('InStock', 'OutOfStock'), confirmed, now + 3600000)).sizes, []);
  // A different catalogue does not get to cancel the original confirmation.
  assert.deepEqual((await run(filtered.replace('InStock', 'OutOfStock'), confirmed, now + 18 * 3600000)).sizes, ['42']);
});

test('SportenSviat checks the unsized men’s shoes first and rejects a different product ID', async () => {
  const [listed] = await scanListings(sports, () => card(1));
  const offer = { ...listed.summary, url: listed.url, price: 45, oldPrice: 60, discount: 25, store: sports.store, image: listed.image };
  const men = { ...offer, id: 'ss-2', url: listed.url.replace('/1-', '/2-'), gender: 'men' };
  const html = '<h1>Мъжки маратонки Nike Run</h1><input id="product_page_product_id" value="2">' +
    '<span id="old_price_display">60,00 €</span><span id="our_price_display">45,00 €</span>' +
    '<script>var productAvailableForOrder=true;var combinations={"1":{"quantity":1,"price":0,"attributes_values":{"4":"42,5"}}};</script>';
  const requests = [];
  const items = await sportSizes(sports, [offer, men], url => { requests.push(url); return html; }, Date.now(), false);
  assert.deepEqual(requests, [men.url, offer.url]);
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].sizes, ['42.5']);
});
