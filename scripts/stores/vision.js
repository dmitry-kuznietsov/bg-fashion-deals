import { parse } from 'node-html-parser';
import { sportBrand } from './sports.js';

const categories = [
  [/бутон|футболни обув|маратонки за футбол|обувки за футбол|стоножк/i, 'footballBoots'],
  [/сандал|джапанк|чехл/i, 'sandals'], [/ботуш|боти/i, 'boots'],
  [/маратонк|спортни обув|кецов|обувки/i, 'shoes'],
  [/тениск|поло риза/i, 'tees'], [/къси панталон|шорти/i, 'shorts'],
  [/суитш|суич|горнищ/i, 'sweatshirts'], [/долнищ|панталон|спортно долно/i, 'trousers'],
  [/клин/i, 'leggings'], [/потник|блуз|топ|бюстие|риза/i, 'tops'],
  [/анцуг|комплект/i, 'tracksuits'], [/яке|жилетк|елек|ветровк/i, 'jackets'],
  [/пола/i, 'skirts'], [/рокл/i, 'dresses'], [/банск/i, 'swimwear'],
  [/ранец|раница|чант|сакове/i, 'bags'], [/шапк|козирк/i, 'caps'],
  [/чорап/i, 'socks'], [/ръкавиц|шал/i, 'otherAccessories'],
];

function genderOf(value) {
  if (/детск|момче|момич|бебеш|юнош|за деца|тийнейдж|малчуган/i.test(value)) return 'kids';
  if (/унисекс|unisex/i.test(value)) return 'unisex';
  if (/дамск|жени|женск/i.test(value)) return 'women';
  if (/мъжк|мъже/i.test(value)) return 'men';
}

function shop(store, prefix, origin) {
  function localUrl(value, photo = false) {
    const url = new URL(value, origin);
    const valid = photo
      ? /^\/files\/(?:thumbs\/files\/)?images\/slike[-_]proizvoda\/media\/[\w./-]+\.(?:jpe?g|png|webp)$/i
      : /^\/[a-z0-9-]+\/\d+-[a-z0-9%._-]+$/i;
    if (url.origin !== origin || url.username || url.password || url.search || url.hash ||
        !valid.test(url.pathname)) throw new Error('Unexpected retailer URL');
    return url.href;
  }
  return { store, prefix, url: origin + '/produkti/sale_list', localUrl, collect };
}

export const sportVision = shop('Sport Vision', 'sv', 'https://www.sportvision.bg');
export const buzz = shop('Buzz', 'bz', 'https://www.buzzsneakers.bg');

function metadata(page) {
  return page.querySelectorAll('script[type="application/ld+json"]').flatMap(script => {
    try {
      const data = JSON.parse(script.rawText);
      return data.mainEntity?.itemListElement || [data];
    } catch { return []; }
  }).filter(item => item['@type'] === 'Product' && item.offers?.priceCurrency === 'EUR' &&
    /^https?:\/\/schema.org\/InStock$/.test(item.offers.availability));
}

function cents(value) {
  const match = value?.trim().match(/^(\d+),(\d{2})(?:\s*EUR)?$/);
  return match && Number(match[1] + match[2]);
}

function sizesIn(node, selector, price, old) {
  const sizes = new Set();
  for (const option of node.querySelectorAll(selector)) {
    const prior = option.getAttribute('data-productsize-oldprice');
    if (option.classList.contains('disabled') || option.hasAttribute('disabled') ||
        cents(option.getAttribute('data-productsize-price')) !== price ||
        (prior && cents(prior) !== old)) continue;
    const value = option.querySelector('.eur-size')?.text.trim().replace(/ 1\/3$/, '⅓')
      .replace(/ 2\/3$/, '⅔').replace(/ 1\/2$/, '.5').replace(/^2XL$/, 'XXL')
      .replace(/^(?:OSFA|OS|ONESIZE|ONE SIZE)$/i, 'one');
    if (/^(?:one|[A-Z0-9.⅓⅔/-]{1,10})$/.test(value || '')) sizes.add(value);
  }
  return [...sizes];
}

function parseCard(source, card, products) {
  const id = card.getAttribute('data-productid');
  const sku = card.getAttribute('data-productcode');
  const href = card.querySelector('.title a')?.getAttribute('href');
  const data = products.get(href);
  if (!data || !/^\d+$/.test(id) || !/^[\w.-]+$/.test(sku || '') || !href.includes('/' + id + '-') ||
      data.offers.url !== href || card.querySelector('.code')?.text.trim() !== sku ||
      !data.image?.includes('/' + sku + '/')) return;
  const price = cents(card.getAttribute('data-productprice'));
  const old = cents(card.getAttribute('data-productprevprice'));
  const visible = card.querySelector('.current-price');
  if (!(old > price && price > 0) || Number(data.offers.price) !== price / 100 ||
      !visible?.text.includes('EUR') || cents(visible.querySelector('.value')?.text) !== price ||
      cents(card.querySelector('.prev-price')?.text) !== old) return;
  const label = card.getAttribute('data-productbrand')?.trim();
  const short = card.querySelector('.product-shortname')?.text || '';
  const categoryName = card.getAttribute('data-productcat')?.trim();
  const category = categories.find(([test]) => test.test(categoryName + ' ' + short))?.[1];
  const gender = genderOf(short) || genderOf(data.description?.slice(0, 340));
  if (!label || !category || !gender || !data.name) return;
  const brand = sportBrand(label) || label;
  const name = data.name.trim();
  const model = (name.toLowerCase().startsWith(label.toLowerCase()) ? name.slice(label.length) : name)
    .replace(categoryName, '').trim() || sku;
  const img = card.querySelector('.img-wrapper img');
  const cover = img?.getAttribute('data-original-img') || img?.getAttribute('src');
  const photo = source.localUrl(data.image, true);
  const image = cover?.includes('/' + sku + '/') ? source.localUrl(cover, true) : photo;
  return { id: source.prefix + '-' + id, sku, brand, model, gender, category, store: source.store,
    url: source.localUrl(href), image, gallery: [photo], price: price / 100, oldPrice: old / 100,
    discount: Math.round(100 * (old - price) / old), sizes: sizesIn(card, '.btn-sizes[data-productsize-price]', price, old) };
}

export function visionPage(source, html, number) {
  const page = parse(html, { blockTextElements: { script: true, style: true, svg: true } });
  const pager = page.querySelector('#auto-load-marker');
  const last = Number(pager?.getAttribute('data-page-count'));
  if (Number(pager?.getAttribute('data-curent-page')) !== number || !Number.isInteger(last) ||
      last < number || last > 500) throw new Error('Unexpected sale pagination');
  const products = new Map(metadata(page).map(p => [p.url, p]));
  const items = [];
  for (const card of page.querySelectorAll('.product-item')) {
    try {
      const item = parseCard(source, card, products);
      if (item?.discount > 0) items.push(item);
    } catch (error) {
      if (error.message !== 'Unexpected retailer URL') throw error;
    }
  }
  return { items, last };
}

export function visionSizes(item, html) {
  const page = parse(html);
  if (!metadata(page).some(p => p.sku === item.sku && p.productID === item.id.slice(3) &&
      p.offers.url === item.url && Number(p.offers.price) === item.price)) return [];
  return sizesIn(page, '.product-attributes li[data-productsize-price]',
    Math.round(item.price * 100), Math.round(item.oldPrice * 100));
}

async function collect(source, read, prior, now) {
  const items = new Map();
  const previous = new Map(prior?.items.map(p => [p.id, p]));
  let last = 1;
  try {
    for (let n = 1; n <= last; n++) {
      const html = await read(source.url + (n === 1 ? '' : '/page-' + n));
      if (!html && n > 1) break;
      const result = visionPage(source, html, n);
      if (n === 1) last = result.last;
      for (const item of result.items) {
        const old = previous.get(item.id);
        if (item.sizes.length) item.sizesAt = new Date(now).toISOString();
        else if (source === sportVision && old?.sku === item.sku && old.url === item.url &&
            old.price === item.price && old.oldPrice === item.oldPrice && now >= Date.parse(old.sizesAt) &&
            now - Date.parse(old.sizesAt) < 86400000) {
          item.sizes = old.sizes;
          item.sizesAt = old.sizesAt;
        }
        items.set(item.id, item);
      }
    }
    if (source === sportVision) {
      const pending = [...items.values()].filter(item => !item.sizes.length);
      const limit = prior ? 380 : 125;
      const offset = prior ? Math.floor(now / 21600000) * limit % (pending.length || 1) : 0;
      for (const item of pending.slice(offset).concat(pending.slice(0, offset)).slice(0, limit)) {
        const detail = await read(item.url);
        if (!detail) continue;
        item.sizes = visionSizes(item, detail);
        item.sizesAt = new Date(now).toISOString();
      }
    }
  } catch (error) {
    throw Object.assign(error, { partial: [...items.values()].filter(p => p.sizes.length) });
  }
  return [...items.values()].filter(p => p.sizes.length);
}
