import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogUrl, parseRoute } from '../src/app/routes.js';
import { catalogData } from '../src/catalog/catalog.js';
import { categoryMenu } from '../src/catalog/categories.js';
import { navigationMenus } from '../src/catalog/navigation.js';
import { selectOffers } from '../src/catalog/selectOffers.js';
import { studioProducts } from '../src/studio/products.js';
import { translations } from '../src/i18n/index.js';

const clothing = ['blazers', 'dresses', 'jackets', 'jeans', 'knitwear', 'shorts', 'skirts',
  'sweatshirts', 'tees', 'tops', 'trousers'];
const footwear = ['shoes', 'sandals'];
const items = [...clothing, ...footwear, 'wallets', 'bags', 'sunglasses', 'caps'].map(category => ({
  category, store: 'Store', brand: 'Brand', sizes: ['L'], gender: 'women', discount: 40,
}));
const catalog = catalogData(items);
const find = (params, t = translations.ru) => selectOffers(catalog.products, params, t).map(p => p.category);

test('clothing and shoes have shareable links, translated search and distinct subcategories', () => {
  for (const [category, expected] of [['clothing', clothing], ['shoes', footwear]]) {
    const params = parseRoute('#/catalog?category=' + category, catalog).params;
    assert.deepEqual(find(params), expected);
    for (const t of Object.values(translations)) assert.deepEqual(find({ q: t[category] }, t), expected);
  }
  assert.deepEqual(find({ category: 'sandals' }), ['sandals']);
  assert.deepEqual(find({ category: 'dresses' }), ['dresses']);
  assert.deepEqual(catalogData(items.filter(p => p.category === 'sandals')).filters.category, ['shoes', 'sandals']);
});

test('clothing combines with gender, brand and size on catalogue and saved pages', () => {
  const demo = catalogData(studioProducts(code => code));
  const params = { category: 'clothing', gender: 'men', brand: 'TESSEN', size: 'M' };
  for (const saved of [true, false]) {
    const route = parseRoute(catalogUrl(params, saved), demo);
    assert.deepEqual(route.params, params);
    const matches = selectOffers(demo.products, route.params, translations.en);
    assert.ok(matches.some(p => p.id === 'dp-010'));
    assert.ok(matches.every(p => p.brand === params.brand && p.gender !== 'women' && p.sizes.includes('M')));
  }
  assert.deepEqual(selectOffers(demo.products, { ...params, size: '42' }, translations.en), []);
});

test('gender menu counts match the linked category, including unisex products but excluding kids', () => {
  const product = (category, gender) => ({ ...items[0], category, gender });
  const data = catalogData([
    product('shoes', 'women'), product('shoes', 'kids'), product('sandals', 'women'),
    product('tees', 'men'), product('wallets', 'unisex'), product('bags', 'women'),
  ]);
  const select = params => selectOffers(data.products, params, translations.en);
  for (const gender of ['women', 'men']) {
    const groups = categoryMenu(select({ gender }));
    const names = groups.flatMap(group => group.categories.map(item => item.name));
    assert.deepEqual(names, gender === 'women' ? ['sneakers', 'sandals', 'bags', 'wallets'] : ['tees', 'wallets']);
    for (const { key, categories } of groups) {
      const total = categories.reduce((sum, item) => sum + item.count, 0);
      for (const { name, count } of [{ name: key, count: total }, ...categories]) {
        const params = { gender, category: name };
        const target = parseRoute(catalogUrl(params), data);
        assert.deepEqual(target.params, params);
        assert.equal(select(target.params).length, count);
        assert.ok(count > 0);
      }
    }
  }
  assert.equal(select({ gender: 'women', category: 'sneakers' })[0].category, 'shoes');
  assert.equal(select({ gender: 'women', category: 'shoes' }).length, 2);
  assert.deepEqual(select({ q: 'accessories' }), select({ category: 'accessories' }));
});

test('department menus link to the matching women’s and men’s subcategories', () => {
  const product = (category, gender) => ({ ...items[0], category, gender });
  const data = catalogData([
    product('dresses', 'women'), product('tees', 'unisex'), product('tees', 'men'),
    product('shoes', 'men'), product('sandals', 'kids'),
  ]);
  const menus = navigationMenus(data.products);
  assert.deepEqual(menus.map(m => m.key), ['women', 'men', 'clothing', 'shoes']);
  for (const menu of menus.slice(2)) {
    const genders = menu.key === 'clothing' ? ['women', 'men'] : ['men'];
    assert.deepEqual(menu.groups.map(g => g.key), genders);
    assert.deepEqual(menu.params, { category: menu.key });
    for (const group of menu.groups) {
      assert.equal(group.gender, group.key);
      assert.equal(group.category, menu.key);
      const total = group.categories.reduce((sum, item) => sum + item.count, 0);
      for (const { name, count } of [{ name: menu.key, count: total }, ...group.categories]) {
        const params = { gender: group.gender, category: name };
        const target = parseRoute(catalogUrl(params), data);
        assert.deepEqual(target.params, params);
        assert.equal(selectOffers(data.products, target.params, translations.ru).length, count);
      }
    }
  }
  assert.deepEqual(navigationMenus([product('wallets', 'unisex')]).map(m => m.key), ['women', 'men']);
});
