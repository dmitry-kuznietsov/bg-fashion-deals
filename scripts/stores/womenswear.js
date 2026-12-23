const categories = [
  [/комплект|костюм|сет /i, 'tracksuits'], [/къси панталон/i, 'shorts'], [/клин/i, 'leggings'],
  [/яке|елек|палто/i, 'jackets'], [/шапка|федора|барета/i, 'caps'], [/гащеризон/i, 'otherClothing'],
  [/рокля/i, 'dresses'], [/пола(?=[ -]|$)/i, 'skirts'],
  [/панталон/i, 'trousers'], [/дънки/i, 'jeans'], [/жилетка|пуловер/i, 'knitwear'],
  [/блуза|бюстие|потник|риза|топ|корсет|поло|боди/i, 'tops'], [/сако|жакет|блейзър/i, 'blazers'],
];
const categoryOf = name => categories.find(([pattern]) => pattern.test(name))?.[1];
const modelName = name => name.match(/[A-Za-z]+(?:[ '-][A-Za-z]+)*/)?.[0].trim();
const unique = values => [...new Set(values.filter(Boolean))];

function sizeLabel(value) {
  const size = value?.trim().toUpperCase();
  if (size === 'УНИВЕРСАЛЕН') return 'one';
  if (size === '2XL') return 'XXL';
  if (size === 'С') return 'S';
  if (size === 'М') return 'M';
  if (size === 'Л') return 'L';
  if (/^(?:[2-5]\d|(?:XXS|XS|S|M|L|XL|XXL)(?:\/(?:XS|S|M|L|XL|XXL))?|[3-6]XL)$/.test(size)) return size;
}

function readFashionHouse(page, html, name, url, card) {
  const category = categoryOf(name);
  const model = modelName(name) || name;
  const id = page.querySelector('input[name="product-id"]')?.getAttribute('value');
  const picker = page.querySelector('variant-radios');
  const labels = picker?.querySelectorAll('legend').map(el => el.text.trim()) || [];
  const sizeIndex = labels.indexOf('Размер');
  if (!category || !model || !/^\d+$/.test(id) || id !== card.id || sizeIndex < 0) return;
  const variants = JSON.parse(picker.querySelector('script[type="application/json"]')?.rawText || '[]');
  const matching = variants.filter(v => v.price === card.price && v.compare_at_price === card.old);
  const available = matching.filter(v => v.available === true);
  const size = v => sizeLabel(v['option' + (sizeIndex + 1)]);
  const sizes = unique(available.map(size));
  if (!sizes.length) return;
  const soldOut = unique(matching.filter(v => v.available === false).map(size)).filter(s => !sizes.includes(s));

  // The listing can show a sold-out colour. Prefer the actual available variants.
  const photos = unique(available.map(v => v.featured_image?.src));
  if (!labels.includes('Цвят') || !photos.length) {
    photos.push(...page.querySelectorAll('.product__media img').map(el => el.getAttribute('src')));
  }
  const gallery = unique(photos).slice(0, 4);
  return {
    id: 'fh-' + id, gender: 'women', brand: 'FashionHouse', category, model, sizes, soldOut,
    gallery: gallery.map(src => photoWidth(src, url, 960)),
    image: gallery.length ? photoWidth(gallery[0], url, 533) : card.image,
  };
}

function photoWidth(src, base, width) {
  const url = new URL(src, base);
  url.searchParams.set('width', width);
  return url.href;
}

function readDaphne(page, html, name, url, card) {
  const id = page.querySelector('input[name=product_id]')?.getAttribute('value');
  const sku = page.querySelector('#product .product-id span')?.text.trim();
  const category = categoryOf(name);
  if (!category || !sku || !/^\d+$/.test(id) || id !== card.id) return;
  const options = page.querySelectorAll('#product .size-form option[data-text]');
  const sizes = unique(options.filter(o => !o.hasAttribute('disabled') && Number(o.getAttribute('data-quantity')) > 0)
    .map(o => sizeLabel(o.getAttribute('data-text'))));
  if (!sizes.length) return;
  const image = page.querySelector('#idimg')?.getAttribute('src');
  if (image !== card.image) return;
  const folder = image.slice(0, image.lastIndexOf('/') + 1);
  const gallery = page.querySelectorAll('a[href]').map(el => el.getAttribute('href'))
    .filter(href => href.startsWith(folder) && /\.jpe?g$/i.test(href));
  return {
    id: 'dp-' + id, gender: 'women', brand: 'Daphne', category, sku, sizes, gallery,
    model: modelName(name) || sku.split('_')[0],
  };
}

export const fashionHouse = {
  store: 'FashionHouse', prefix: 'fh', url: 'https://fashion-house.bg/collections/sale-damski-drehi',
  path: /^\/products\/[a-zA-Z0-9%_-]+$/, media: /^\/cdn\/shop\/(?:files|products)\/[^/]+\.(?:jpe?g|png|webp)$/i,
  card: '.product-card-wrapper', link: '.card__heading a', image: '.card__media img',
  old: '.price__sale s.price-item--regular', price: '.price__sale .price-item--sale',
  cardId: node => node.querySelector('.card__heading a')?.getAttribute('id')?.match(/-(\d+)$/)?.[1],
  details: readFashionHouse,
};

export const daphne = {
  store: 'Daphne', prefix: 'dp', url: 'https://daphne.bg/rokli/sale',
  path: /^\/[a-z0-9-]+$/, media: /^\/image\/cache\/catalog\/[^?]+\.jpe?g$/i,
  card: '.item > a', image: 'img.base-img', old: '.product-price .old-price',
  price: '.product-price .new-price', badge: '.discounted-percentage',
  detailOld: '#product .old-price.price-inside', detailPrice: '#product .price.price-inside',
  cardId: node => node.querySelector('.item-info')?.getAttribute('id'),
  details: readDaphne,
};
