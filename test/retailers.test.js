import test from 'node:test';
import assert from 'node:assert/strict';
import { buzz, sportVision, visionPage, visionSizes } from '../scripts/stores/vision.js';
import { categoryOf } from '../scripts/stores/puma.js';
import { sportsDescription } from '../scripts/stores/sports.js';
import { normalizeOffer } from '../scripts/normalize.js';
import { distinctOffers } from '../scripts/duplicates.js';
import { validateStore } from '../scripts/snapshot.js';
import { parseRoute } from '../src/app/routes.js';

function fixture(source) {
  const root = new URL(source.url).origin;
  const url = root + '/sportni-obuvki/7654-nike-run';
  const image = root + '/files/images/slike-proizvoda/media/NK1/NK101/images/NK101.jpg';
  const meta = { '@type': 'Product', sku: 'NK101', productID: '7654', image, name: 'Nike Run', url,
    description: 'Мъжки маратонки',
    offers: { url, price: '60.99', priceCurrency: 'EUR', availability: 'https://schema.org/InStock' } };
  const options = ['42 2/3', '41', '45'].map((size, index) =>
    '<li class="btn-sizes' + (index === 1 ? ' disabled' : '') + '" data-productsize-price="' +
    (index === 2 ? '58,99' : '60,99') + '"><span class="eur-size">' + size + '</span></li>').join('');
  const list = '<script type="application/ld+json">' + JSON.stringify({ mainEntity: { itemListElement: [meta] } }) +
    '</script><div id="auto-load-marker" data-curent-page="1" data-page-count="1"></div>' +
    '<div class="product-item" data-productid="7654" data-productcode="NK101" data-productprice="60,99" ' +
    'data-productprevprice="100,00" data-productbrand="Nike" data-productcat="Маратонки">' +
    '<div class="title"><a href="' + url + '">Nike Run</a></div><span class="code">NK101</span>' +
    '<div class="current-price"><span class="value">60,99</span> EUR</div><div class="prev-price">100,00 EUR</div>' +
    (source === buzz ? options : '') + '</div>';
  const detail = '<script type="application/ld+json">' + JSON.stringify(meta) +
    '</script><ul class="product-attributes">' + options + '</ul>';
  return { list, detail };
}

test('Buzz checks EUR listing price and only enabled EU sizes at the advertised price', () => {
  const { list } = fixture(buzz);
  const items = visionPage(buzz, list, 1).items;
  validateStore(buzz, items);
  assert.deepEqual(items[0].sizes, ['42⅔']);
  assert.equal(items[0].category, 'shoes');
  assert.equal(items[0].gender, 'men');
  for (const bad of [list.replace('InStock', 'OutOfStock'), list.replace('EUR', 'GBP'),
    list.replace('60.99', '60.89'), list.replace('data-productcode="NK101"', 'data-productcode="NK102"'),
    list.replace('/files/images/', '/bad/'), list.replace('100,00 EUR', '119,00 EUR')]) {
    assert.equal(visionPage(buzz, bad, 1).items.length, 0);
  }
  assert.throws(() => visionPage(buzz, list, 2), /pagination/);
});

test('Sport Vision requires matching detail and listing IDs, SKU, price, host and available size', async () => {
  const { list, detail } = fixture(sportVision);
  const [item] = visionPage(sportVision, list, 1).items;
  assert.deepEqual(item.sizes, []);
  assert.throws(() => validateStore(sportVision, [item]));
  assert.deepEqual(visionSizes(item, detail), ['42⅔']);
  for (const bad of [detail.replace('NK101', 'BAD'), detail.replace('7654', '1234'),
    detail.replace('60.99', '61.99'), detail.replace('InStock', 'OutOfStock')]) {
    assert.deepEqual(visionSizes(item, bad), []);
  }
  const offers = await sportVision.collect(sportVision, url => url === sportVision.url ? list : detail, null, Date.now());
  validateStore(sportVision, offers);
  assert.throws(() => sportVision.localUrl('https://other.invalid/sportni-obuvki/7654-nike-run'));
});

test('do not classify sneaker names containing Boot as boots, or a polo or singlet as miscellaneous', () => {
  assert.equal(categoryOf('Bootero Sneakers', 'Footwear'), 'shoes');
  assert.equal(categoryOf('Desierto Boots', 'Footwear'), 'boots');
  assert.equal(categoryOf('Football Boots', 'Footwear'), 'footballBoots');
  assert.equal(categoryOf('Racing Polo', 'Apparel'), 'tees');
  assert.equal(categoryOf('Golf Singlet', 'Apparel'), 'tops');
  assert.equal(categoryOf('Track Pant', 'Apparel'), 'trousers');
  assert.equal(categoryOf('Quarter-Zip Track Jacket', 'Apparel'), 'jackets');
  assert.equal(categoryOf('Crew Training Pants', 'Apparel'), 'trousers');
  assert.equal(categoryOf('Crew Socks Unisex', 'Accessories'), 'socks');
  assert.equal(sportsDescription('Мъжки анцуг Nike Sport').category, 'tracksuits');
  assert.equal(sportsDescription('Обувки за футбол adidas X').category, 'footballBoots');
});

test('exact duplicate URLs with different listing IDs redirect old links, preserving distinct products and sizes', () => {
  const item = { id: 'ss-1', store: 'SportenSviat', model: 'Run', brand: 'Nike', sku: 'NK-1',
    price: 37, oldPrice: 70, sizes: ['41', '42'], url: 'https://sportensviat.bg/shoes/1-run.html' };
  const other = { ...item, id: 'ss-2', url: item.url.replace('/1-', '/2-'), sizes: ['42', '41'] };
  const products = distinctOffers([item, other]);
  assert.equal(products.length, 1);
  assert.equal(parseRoute('#/product/ss-2', { products, filters: {} }).product.id, 'ss-1');
  for (const changes of [{ price: 39 }, { model: 'Sprint' }, { sizes: ['43'] }, { store: 'Buzz' },
    { sku: 'NK-2' }, { url: other.url.replace('run', 'blue') }]) {
    assert.equal(distinctOffers([item, { ...other, ...changes }]).length, 2);
  }
});

test('normalization keeps children’s shoe runs out of the adult menu and resolves case-only brand aliases', () => {
  const item = { store: 'SportenSviat', model: 'Court Low', brand: 'Nike', category: 'shoes', gender: 'unisex' };
  const normalize = changes => normalizeOffer({ ...item, sizes: ['30', '32.5'], ...changes });
  assert.equal(normalize({}).gender, 'kids');
  assert.equal(normalize({ sizes: [] }).gender, 'unisex');
  assert.equal(normalize({ sizes: ['40', '42'] }).gender, 'unisex');
  assert.equal(normalize({ sizes: ['36'], model: 'Carson Runner JR' }).gender, 'kids');
  assert.equal(normalize({ store: 'Buzz', sizes: ['4', '7'] }), undefined);
  assert.deepEqual(normalize({ category: 'jackets', sizes: ['140 см', '140 cm'] }).sizes, ['140 cm']);
  assert.equal(normalize({ brand: 'THE NORTH FACE' }).brand, 'The North Face');
  const route = parseRoute('#/catalog?brand=SALOMON', { filters: { brand: ['Salomon'] } });
  assert.equal(route.params.brand, 'Salomon');
});
