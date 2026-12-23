import test from 'node:test';
import assert from 'node:assert/strict';
import { teamsport, teamsportPage } from '../scripts/stores/teamsport.js';
import { validateStore } from '../scripts/snapshot.js';

const metadata = Buffer.from(JSON.stringify({
  item_id: 'TEST-01', item_brand: 'NIKE', item_category: 'Обувки', item_category3: 'Обувки за футбол', price: '35.00',
})).toString('base64');
const href = '/product/shoes-N_TEST-01-basic.html?i=678&complects=';
const page = `<span id="results-count">80 продукта, 1 страница</span>
  <div><input data-filter="isNotOnline"><label>Продукти с наличност в магазините (80)</label></div>
  <input data-filter="genderId" checked value="2"><li class="active"><a rel="1">1</a></li>
  <div class="item preview" data-id="678">
    <a class="image" data-gtm="` + metadata + `" href="` + href + `">
      <img data-src="https://cdn.sportdepot.bg/files/catalog/list/TEST-01_01.jpg">
    </a>
    <a class="item-brand">NIKE</a><a class="title" href="` + href + `">Обувки Test</a>
    <div class="price">
      <span class="current">Текуща цена: 35,00 €</span>
      <span class="price-savings price-desc">Редовна цена: 50,00 €</span>
      <span class="price-desc">Спестявате: 15,00 €</span>
    </div>
  </div>`;

test('Absolute Teamsport identifies the item and requires store stock across the full filtered group', () => {
  const { items, last } = teamsportPage(page, 'men', 1);
  assert.equal(last, 1);
  validateStore(teamsport, items);
  assert.equal(items[0].stock, 'stores');
  assert.equal(items[0].discount, 30);
  assert.equal(items[0].sku, 'TEST-01');
  assert.equal(items[0].category, 'footballBoots');
  assert.deepEqual(items[0].sizes, []);
  assert.throws(() => teamsportPage(page, 'women', 1), /stock/);
  assert.throws(() => teamsportPage(page.replace('(80)', '(79)'), 'men', 1), /stock/);
  assert.throws(() => validateStore(teamsport, [{ ...items[0], id: 'at-679' }]));
});

test('reject incorrect prices, savings, SKU, ID and foreign media', () => {
  for (const bad of [page.replace('35,00', '36,00'), page.replace('15,00', '14,00'),
    page.replace('TEST-01_01.jpg', 'OTHER-01_01.jpg'), page.replace('cdn.sportdepot.bg', 'example.com'),
    page.replace('data-id="678"', 'data-id="679"')]) {
    assert.equal(teamsportPage(bad, 'men', 1).items.length, 0);
  }
});

test('store sizes must match the selected size filter and the same item and price pair', async () => {
  const withChoices = page + '<div><input data-filter="size" value="90"><label>40 1/2 (1)</label></div>';
  const sizePage = page.replace('data-filter="genderId" checked value="2"', 'data-filter="size" checked value="90"');
  function load(filtered) {
    return teamsport.collect(teamsport, url => {
      const params = new URL(url).searchParams;
      if (params.get('size') === '90') return filtered;
      return withChoices.replace('checked value="2"', 'checked value="' + params.get('genderId') + '"');
    });
  }
  const [offer] = await load(sizePage);
  validateStore(teamsport, [offer]);
  assert.deepEqual(offer.sizes, ['40.5']);
  assert.deepEqual((await load(sizePage.replace('50,00', '55,00').replace('15,00', '20,00')))[0].sizes, []);
  assert.throws(() => teamsportPage(sizePage, undefined, 1, '49'), /stock/);
});
