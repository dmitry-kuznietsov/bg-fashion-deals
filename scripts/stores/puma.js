import { parse } from 'node-html-parser';

const origin = 'https://eu.puma.com';
const storefront = origin + '/bg/en/';
const categories = [
  [/football boots|football shoes/i, 'footballBoots'], [/slides?|sandals?|flip.flops?/i, 'sandals'],
  [/\bboots?\b(?! sneakers)/i, 'boots'], [/leggings?|tights?/i, 'leggings'], [/swim|bikini/i, 'swimwear'], [/shorts\b|skorts?/i, 'shorts'],
  [/tracksuits?|\bsets?\b|outfits?|\b(suit|babykit|minikit)\b/i, 'tracksuits'],
  [/socks?/i, 'socks'], [/cardigans?/i, 'knitwear'],
  [/sweatshirts?|hoodies?|sweaters?/i, 'sweatshirts'], [/jackets?|vests?|coats?|windbreakers?|parkas?|anoraks?/i, 'jackets'],
  [/jerseys?|t.shirts?|\btees?\b|\bpolo\b/i, 'tees'],
  [/trousers?|pants?\b|joggers?/i, 'trousers'], [/skirts?/i, 'skirts'], [/dress(es)?\b/i, 'dresses'],
  [/bra\b|tops?\b|shirts?\b|tanks?\b|singlet|longsleeve/i, 'tops'],
  [/\bcrew\b|quarter.zip/i, 'sweatshirts'],
  [/wallets?/i, 'wallets'], [/bags?\b|backpack|sack|pouch|\btote\b/i, 'bags'], [/sunglasses/i, 'sunglasses'],
  [/caps?\b|beanie|hats?\b|visor/i, 'caps'],
];

export function categoryOf(name, division) {
  if (division === 'Footwear') return categories.slice(0, 3).find(([pattern]) => pattern.test(name))?.[1] || 'shoes';
  if (division === 'Accessories' && /(?:^| )(?:football|ball|pump|bottle|shin guard|racket|bat|towel|mat|equipment|sneaker cleaner)(?:s)?$/i.test(name)) return;
  return categories.slice(3).find(([pattern]) => pattern.test(name))?.[1] ||
    ({ Apparel: 'otherClothing', Accessories: 'otherAccessories' })[division];
}

export function pumaUrl(value, photo = false) {
  const url = new URL(value, origin);
  const valid = photo
    ? url.origin === 'https://images.puma.com' && !url.search &&
      /^\/image\/upload\/[a-zA-Z0-9_,:.-]+\/global\/[A-Z0-9]+\/[A-Z0-9]+\/[a-zA-Z0-9%_.,'/~!&+:()=-]+$/.test(url.pathname)
    : url.origin === origin && /^\/bg\/en\/pd\/[a-zA-Z0-9%_.'~!&+:()=-]+\/[A-Z0-9]+$/.test(url.pathname) &&
      /^\?swatch=[A-Z0-9]{2}$/.test(url.search);
  if (!valid || url.username || url.password || url.hash) throw new Error('Unexpected PUMA URL ' + url.origin + url.pathname.slice(0, 180));
  return url.href;
}

function price(card, id) {
  const label = card.querySelector('[data-test-id="' + id + '"]')?.text.trim();
  if (/^[0-9]+,\d{2}\s*€$/.test(label)) return Number(label.replace(/\D/g, '')) / 100;
}

// Use the public listing, its structured EUR offer and the matching colour variant together.
function offer(card, hit, item, group) {
  const v = hit?.variantProduct;
  const master = hit?.masterProduct;
  const sku = card.getAttribute('data-product-id');
  if (!v || !master || v.id !== sku || master.brand !== 'PUMA' || !/^[A-Z0-9]{6,9}_[A-Z0-9]{2}$/.test(sku) ||
      !v.orderable || v.isAppExclusive || master.isAppExclusive || !master.orderable || !v.name ||
      item?.offers?.priceCurrency !== 'EUR' || !/^https?:\/\/schema.org\/InStock$/.test(item.offers.availability)) return;
  const sale = price(card, 'sale-price');
  const regular = price(card, 'price');
  if (!(sale > 0 && regular > sale) || item.offers.price !== sale || v.productPrice?.salePrice !== sale ||
      v.productPrice.price !== regular || v.productPrice.isSalePriceElapsed ||
      card.querySelector('[data-test-id="rrp-text"]')?.text.trim() !== 'RRP:') return;
  const category = categoryOf(v.name, master.productDivision);
  if (!category) return;
  const url = pumaUrl(card.querySelector('[data-test-id="product-list-item-link"]').getAttribute('href'));
  const [style, color] = sku.split('_');
  if (url !== item.url || !url.endsWith('/' + style + '?swatch=' + color)) return;
  const gallery = [...new Set([item.image, ...(v.images || []).map(image => image.href)])]
    .filter(src => src?.includes('/global/' + style + '/' + color + '/'))
    .slice(0, 4).map(src => pumaUrl(src, true));
  if (!gallery.length) return;
  const gender = group === 'kids' ? 'kids' : /\bunisex\b/i.test(v.name) ? 'unisex' :
    /\bwomen(?:'s)?\b/i.test(v.name) ? 'women' : /\bmen(?:'s)?\b/i.test(v.name) ? 'men' : group;
  const model = v.name.replace(/^PUMA\s+/i, '').replace(/\s+(?:unisex|men|women|kids|youth|toddlers)$/i, '');
  return {
    id: 'pu-' + sku.replace('_', '-'), sku, brand: 'Puma', store: 'PUMA', category, gender, model, url,
    price: sale, oldPrice: regular, reference: 'rrp', discount: Math.round(100 * (Math.round(regular * 100) - Math.round(sale * 100)) / Math.round(regular * 100)),
    image: gallery[0].replace('w_2000,h_2000', 'w_500,h_500'), gallery,
    sizes: [], stock: 'listing',
  };
}

export function pumaPage(html, group, number, sizeCode) {
  const page = parse(html, { blockTextElements: { script: true, style: true, svg: true, noscript: true } });
  const state = JSON.parse(page.querySelector('#__NEXT_DATA__')?.rawText || '{}');
  const entries = Object.values(state.props?.urqlState || {});
  // Filtered pages embed both the unfiltered search and the actual selection.
  const search = entries.filter(row => row.data?.includes('"searchProducts"'))
    .map(row => JSON.parse(row.data).searchProducts).find(query => {
      const result = query?.itemsSection?.results;
      if (!result) return false;
      const location = new URLSearchParams(result.urlParams).get('fh_location') || '';
      return sizeCode ? location.split('/').includes('size_facet>{' + sizeCode + '}') &&
        query.facets?.some(group => group.filters?.some(f => f.on === 'size_facet' && f.selected === true))
        : !location.includes('/size_facet>');
    });
  const listing = search?.itemsSection;
  const results = listing?.results;
  if (!results || results.currentSet !== number || !(results.totalItems > 0 && results.viewSize > 0) ||
      results.startIndex !== (number - 1) * results.viewSize) throw new Error('Unexpected PUMA page ' + number);
  const products = new Map();
  for (const script of page.querySelectorAll('script[type="application/ld+json"]')) {
    const data = JSON.parse(script.rawText);
    for (const { item } of data.itemListElement || data.mainEntity?.itemListElement || []) {
      if (item?.url && item.offers) products.set(item.url, item);
    }
  }
  const hits = new Map(listing.items.map(it => [it.id, it.productSearchHit]));
  const offers = [];
  for (const card of page.querySelectorAll('li[data-product-id]')) {
    const link = card.querySelector('[data-test-id="product-list-item-link"]');
    if (!link || link.getAttribute('aria-disabled') === 'true') continue;
    const item = products.get(new URL(link.getAttribute('href'), origin).href);
    try {
      const result = offer(card, hits.get(card.getAttribute('data-product-id')), item, group);
      if (result) offers.push(result);
    } catch (error) {
      if (!error.message.startsWith('Unexpected PUMA URL')) throw error;
      console.warn('Skipped PUMA item with unsupported URL', card.getAttribute('data-product-id'));
    }
  }
  if (hits.size && !products.size) throw new Error('Missing PUMA structured prices');
  const sizes = search.facets?.flatMap(group => group.filters || [])
    .find(f => f.on === 'size_facet')?.filterSection?.map(section => section.link[0]?.name) || [];
  return { offers, sizes, last: Math.ceil(results.totalItems / results.viewSize) };
}

async function collectPuma(source, read) {
  const items = new Map();
  let pages = 0;
  for (const outlet of [false, true]) {
    for (const group of ['men', 'women', 'kids']) {
      const path = outlet ? 'outlet/' + group : group + '/sale';
      let last = 1;
      for (let number = 1; number <= last; number++) {
        const url = storefront + path + (number > 1 ? '?page=' + number : '');
        let result;
        try {
          const html = await read(url);
          if (!html) throw new Error('Missing PUMA listing');
          result = pumaPage(html, group, number);
        } catch (error) {
          throw Object.assign(new Error(path + ' page ' + number + ': ' + error.message), { partial: [...items.values()] });
        }
        const { offers, last: end } = result;
        if (number === 1) last = end;
        pages++;
        for (const item of offers) {
          const previous = items.get(item.id);
          if (!previous) items.set(item.id, item);
          else if (previous.gender !== item.gender && group !== 'kids') previous.gender = 'unisex';
        }
      }
    }
  }
  console.log(source.store, pages, 'sale and outlet pages,', items.size, 'unique offers');
  return [...items.values()];
}

export const puma = {
  store: 'PUMA', prefix: 'pu', url: storefront + 'outlet', localUrl: pumaUrl, collect: collectPuma,
};
