import { parse } from 'node-html-parser';

const origin = 'https://www.absolute-teamsport.bg';
const store = 'Absolute Teamsport';
const genders = ['unisex', 'women', 'men', 'kids'];
const brandNames = new Map([
  ['NIKE', 'Nike'], ['NIKE TEAMWEAR', 'Nike'], ['ADIDAS', 'adidas'], ['ADIDAS TEAM', 'adidas'],
  ['ADIDAS ORIGINALS', 'adidas'], ['PUMA', 'Puma'], ['PUMA TEAMWEAR', 'Puma'], ['PUMA UNDERWEAR', 'Puma'],
  ['NEW BALANCE', 'New Balance'], ['UNDER ARMOUR', 'Under Armour'], ['ERREA', 'Erreà'], ['ERREA TEAMS', 'Erreà'],
  ['JORDAN', 'Jordan'], ['REEBOK', 'Reebok'], ['LOTTO', 'Lotto'], ['SKECHERS', 'Skechers'],
]);

const categories = [
  [/за футбол/i, 'footballBoots'], [/джапанки|сандали/i, 'sandals'],
  [/потници|бюстиета|блузи/i, 'tops'], [/тениски/i, 'tees'], [/къси панталони/i, 'shorts'],
  [/анцузи/i, 'tracksuits'], [/суитшърти|горнища/i, 'sweatshirts'], [/поли/i, 'skirts'],
  [/жилетки|пуловери/i, 'knitwear'], [/долнище|панталони/i, 'trousers'], [/клин/i, 'leggings'],
  [/рокли/i, 'dresses'], [/якета|елеци|ветровки/i, 'jackets'], [/чорапи/i, 'socks'],
  [/раници|мешки|сакове|чант/i, 'bags'], [/шапки|козирки/i, 'caps'],
];

function departmentOf(data) {
  const parent = { 'Облекло': 'otherClothing', 'Обувки': 'shoes', 'Аксесоари': 'otherAccessories' }[data.item_category];
  if (!parent || /тренировъчни аксесоари/i.test(data.item_category3)) return;
  return categories.find(([test]) => test.test(data.item_category3))?.[1] || parent;
}

// Public manufacturer views identify both the style and the three-digit colour.
// Never substitute a similar style, a generic colour or another shop's product.
const media = 'https://underarmour.scene7.com/is/image/Underarmour/';
const dimensions = '?wid=600&hei=600&fmt=jpg';

function brandPhotos(item) {
  if (item.brand !== 'Under Armour' || !/^\d{7}-\d{3}$/.test(item.sku)) return [];
  const sku = item.sku;
  const assets = item.category === 'shoes'
    ? [sku + '_DEFAULT', sku + '_PAIR']
    : ['V5-' + sku + '_FC', 'PS' + sku + '_HF'];
  if (item.category === 'bags') assets.push('V5-' + sku + '_FSF');
  return assets.map(asset => media + asset + dimensions);
}

function localUrl(value, photo = false) {
  const url = new URL(value, origin);
  const valid = photo
    ? url.origin === 'https://cdn.sportdepot.bg' && !url.search &&
      /^\/files\/catalog\/list\/[a-zA-Z0-9._-]+\.jpe?g$/i.test(url.pathname)
    : url.origin === origin && /^\/product\/[a-zA-Z0-9%._-]+\.html$/.test(url.pathname) && /^\?i=\d+$/.test(url.search);
  if (!valid || url.username || url.password || url.hash) throw new Error('Unexpected Teamsport URL');
  return url.href;
}

function cents(card, selector) {
  const price = card.querySelector(selector)?.text.match(/(\d+),(\d{2})\s*€/);
  if (price) return Number(price[1] + price[2]);
}

function parseCard(card, gender) {
  const id = card.getAttribute('data-id');
  const link = card.querySelector('a.image');
  const title = card.querySelector('a.title');
  const href = link?.getAttribute('href');
  if (!/^\d+$/.test(id) || !href || href !== title?.getAttribute('href')) return;
  const url = localUrl(href.replace(/&complects=$/, ''));
  const image = localUrl(link.querySelector('img')?.getAttribute('data-src'), true);
  // Cross-check visible prices and identity with the public item metadata on the same link.
  const data = JSON.parse(Buffer.from(link.getAttribute('data-gtm') || '', 'base64').toString('utf8'));
  const sku = data.item_id;
  const label = card.querySelector('.item-brand')?.text.trim();
  const category = departmentOf(data);
  const price = cents(card, '.price .current');
  const old = cents(card, '.price .price-savings');
  const difference = cents(card, '.price .price-desc:last-child');
  if (!category || !label || label !== data.item_brand?.trim() || !/^[a-zA-Z0-9._-]+$/.test(sku) ||
      !url.endsWith('?i=' + id) || !url.includes('_' + sku + '-') || !image.includes('/' + sku + '_') ||
      !(old > price && price > 0) || difference !== old - price || Number(data.price) !== price / 100) return;
  const brand = brandNames.get(label) || label;
  const name = title.text.trim().replace(/\s+/g, ' ');
  const model = name.replace(/^[^a-z0-9]+/i, '').trim() || name;
  return {
    id: 'at-' + id, sku, store, brand, model, gender, category, image, gallery: [image], url,
    price: price / 100, oldPrice: old / 100, discount: Math.round(100 * difference / old),
    sizes: [], stock: 'stores',
  };
}

function sizeLabel(raw) {
  const size = raw.trim().replace(/ 1\/2$/, '.5').replace(/ 1\/3$/, '⅓').replace(/ 2\/3$/, '⅔');
  if (size === 'One Size' || size === 'OSFA') return 'one';
  if (/^X{3,5}L$/.test(size)) return (size.length - 1) + 'XL';
  if (/^[A-Z\d./⅓⅔-]{1,12}$/.test(size)) return size;
}

function readSizes(page) {
  const choices = new Map();
  for (const field of page.querySelectorAll('input[data-filter=size]')) {
    const id = field.getAttribute('value');
    const label = field.parentNode.text.trim().match(/^(.+?)\s+\(\d+\)$/);
    const size = label && sizeLabel(label[1]);
    if (size && /^\d+$/.test(id)) choices.set(id, size);
  }
  return choices;
}

export function teamsportPage(html, gender, number, sizeId) {
  const page = parse(html, { blockTextElements: { script: true, style: true, svg: true, noscript: true } });
  const result = page.querySelector('#results-count')?.text.match(/(\d+)\s+продукт[аи]?,\s*(\d+)\s+страниц[аи]/i);
  const current = page.querySelector('li.active a[rel]')?.getAttribute('rel');
  const filter = sizeId ? 'size' : 'genderId';
  const selected = page.querySelector('input[data-filter=' + filter + '][checked]')?.getAttribute('value');
  const stockCount = page.querySelector('input[data-filter=isNotOnline]')?.parentNode.text
    .match(/Продукти с наличност в магазините\s*\((\d+)\)/i)?.[1];
  // This is a store-stock count. Only apply it if it covers the entire result set.
  if (!result || stockCount !== result[1] || selected !== (sizeId || String(genders.indexOf(gender))) ||
      Number(current || 1) !== number || Number(result[2]) < number) throw new Error('Unconfirmed Teamsport page or stock');
  const items = [];
  for (const card of page.querySelectorAll('.item.preview')) {
    try {
      const offer = parseCard(card, gender);
      if (offer?.discount > 0) items.push(offer);
    } catch (error) {
      if (!(error instanceof SyntaxError) && error.message !== 'Unexpected Teamsport URL') throw error;
      console.warn('Skipped invalid Teamsport product', card.getAttribute('data-id'));
    }
  }
  return { items, last: Number(result[2]), sizes: !sizeId && number === 1 ? readSizes(page) : undefined };
}

async function collect(source, read) {
  const unique = new Map();
  const sizes = new Map();
  let pages = 0;
  for (const gender of ['men', 'women', 'kids', 'unisex']) {
    let last = 1;
    for (let number = 1; number <= last; number++) {
      const query = '?' + (number > 1 ? 'page=' + number + '&' : '') + 'genderId=' + genders.indexOf(gender);
      let result;
      try {
        const html = await read(source.url + query);
        if (!html) throw new Error('Missing outlet page');
        result = teamsportPage(html, gender, number);
      } catch (error) {
        throw Object.assign(new Error(gender + ' page ' + number + ': ' + error.message), { partial: [...unique.values()] });
      }
      if (number === 1) {
        last = result.last;
        for (const [id, label] of result.sizes) sizes.set(id, label);
      }
      pages++;
      for (const offer of result.items) {
        const cached = unique.get(offer.id);
        if (!cached) unique.set(offer.id, offer);
        else if (gender !== cached.gender && gender !== 'kids') cached.gender = 'unisex';
      }
    }
  }
  // The public shop can confirm many sizes in one request. Only attach sizes
  // to the very same product, SKU and EUR price pair in the gender listings.
  let sizePages = 0;
  try {
    for (const [id, size] of sizes) {
      let last = 1;
      for (let number = 1; number <= last; number++) {
        const query = '?' + (number > 1 ? 'page=' + number + '&' : '') + 'size=' + id;
        const html = await read(source.url + query);
        if (!html) continue;
        let result;
        try {
          result = teamsportPage(html, undefined, number, id);
        } catch (error) {
          if (!error.message.startsWith('Unconfirmed Teamsport')) throw error;
          console.warn(store, 'skipped unconfirmed size', size, 'page', number);
          break;
        }
        if (number === 1) last = result.last;
        sizePages++;
        for (const item of result.items) {
          const offer = unique.get(item.id);
          if (offer && offer.sku === item.sku && offer.url === item.url &&
              offer.price === item.price && offer.oldPrice === item.oldPrice &&
              !offer.sizes.includes(size)) offer.sizes.push(size);
        }
      }
    }
  } catch (error) {
    console.warn(store, 'size checks stopped:', error.message);
  }
  const offers = [...unique.values()];
  console.log(store, pages, 'outlet pages,', sizePages, 'size pages,', unique.size, 'unique offers,',
    offers.filter(p => p.sizes.length).length, 'with sizes');
  return offers;
}

export const teamsport = {
  store, prefix: 'at', brandPhotos, url: origin + '/outlet', photoOrigin: 'https://cdn.sportdepot.bg', localUrl, collect,
};
