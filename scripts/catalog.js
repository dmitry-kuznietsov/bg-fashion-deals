import { parse } from 'node-html-parser';
import { teamsport } from './stores/teamsport.js';
import { puma } from './stores/puma.js';
import { sportsDescription, sportListing } from './stores/sports.js';
import { fashionHouse, daphne } from './stores/womenswear.js';

const pageOptions = { blockTextElements: { script: true, style: true, pre: true, svg: true, noscript: true } };
const productPath = /\.html$/;
const photoPath = /\.jpe?g$/i;

export const sources = [
  { store: 'Sportmoda', prefix: 'sm', details: sportmoda,
    detailOld: '.product-shop .old-price .price', detailPrice: '.product-shop .special-price .price',
    url: 'https://www.sportmoda.bg/razprodajba',
    card: '.products-grid li.item', link: '.product-name a', old: '.old-price .price',
    price: '.special-price .price', badge: '.sale-product-icon' },
  { store: 'SportenSviat', prefix: 'ss', details: sportenSviat, summary: sportListing,
    detailOld: '#old_price_display', detailPrice: '#our_price_display',
    url: 'https://sportensviat.bg/prices-drop',
    card: '.product-container', link: 'a.product-name', old: '.content_price .old-price',
    price: '.content_price .price', badge: '.price-percent-reduction' },
  fashionHouse,
  daphne,
  puma,
  teamsport,
];

export function localUrl(source, value, photo = false) {
  if (!value) return;
  if (source.localUrl) return source.localUrl(value, photo);
  const url = new URL(value, source.url);
  const path = photo ? source.media || photoPath : source.path || productPath;
  const validParams = !url.search || (photo && source === fashionHouse &&
    [...url.searchParams].every(([key, v]) => /^(?:v|width)$/.test(key) && /^\d+$/.test(v)));
  if (url.origin !== new URL(source.url).origin || url.username || url.password ||
      !validParams || url.hash || !path.test(url.pathname)) throw new Error('Unexpected public URL');
  return url.href;
}

function cents(node, selector) {
  const value = node.querySelector(selector)?.text.trim();
  if (!value || !/^(?:\d+[,.]\d{2}\s*€|€\s*\d+[,.]\d{2})$/.test(value)) return;
  return Number(value.replace(/\D/g, ''));
}

export function listings(source, html) {
  const page = typeof html === 'string' ? parse(html, pageOptions) : html;
  const cards = new Map();
  for (const card of page.querySelectorAll(source.card)) {
    const link = source.link ? card.querySelector(source.link) : card;
    const url = localUrl(source, link?.getAttribute('href'));
    const old = cents(card, source.old);
    const price = cents(card, source.price);
    if (!url || !old || !price || price >= old) continue;
    const discount = Math.round(100 * (old - price) / old);
    if (!discount || source.badge && card.querySelector(source.badge)?.text.trim() !== '-' + discount + '%') continue;
    const img = card.querySelector(source.image || 'img');
    const image = localUrl(source, img?.getAttribute('data-original') || img?.getAttribute('src'), true);
    if (!image) continue;
    const summary = source.summary?.(card, url, image);
    if (summary) summary.gallery = summary.gallery.map(src => localUrl(source, src, true));
    cards.set(url, { url, image, old, price, discount, id: source.cardId?.(card), summary });
  }
  if (!cards.size) throw new Error('No verified discounts for ' + source.store);
  return [...cards.values()];
}

const unique = values => [...new Set(values.filter(Boolean))];
const text = (node, selector) => node.querySelector(selector)?.text.trim().replace(/\s+/g, ' ') || '';

function productCode(page) {
  for (const script of page.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.rawText);
      if (data['@type'] === 'Product' && data.sku) return String(data.sku).trim();
    } catch { /* Optional metadata can be malformed. */ }
  }
}

function sportmoda(page, html, name, url) {
  if (!page.querySelector('.availability.in-stock')) return;
  const config = JSON.parse(html.match(/new Product\.Config\((.*)\);/)?.[1] || '{}');
  const options = Object.values(config.attributes || {}).find(attr => attr.code === 'size')?.options || [];
  const sizes = options.filter(o => o.products.length && Number(o.price) === 0)
    .map(o => o.label.replace(/^№\s*/, '').replace('.1/3', '⅓').replace('.2/3', '⅔'));
  const description = text(page, '.breadcrumbs') + ' ' + text(page, '.product-shop .std');
  const gender = /детск|момич|момче/i.test(description) ? 'kids' :
    /дамск/i.test(description) ? 'women' : /мъжк/i.test(description) ? 'men' : 'unisex';
  const brand = ['Puma', 'Nike', 'adidas', 'Calvin Klein', 'Scarpe Italiane', 'Miss Sixty', 'Timberland',
    'Hi Tec', 'Hush Puppies', 'Fly London', 'Dr. Martens', 'House of Dereon', 'Paris Hilton',
    'Pointer', 'Diesel', 'LEGO', 'Reef'].find(b => name.toLowerCase().includes(b.toLowerCase()));
  if (!brand || !gender || !/^\d+$/.test(config.productId) || !sizes.length) return;
  const model = name.replace(new RegExp(brand, 'i'), '').replace(/[^a-zA-Z0-9 .&'+/-]/gu, '')
    .replace(/\s+/g, ' ').replace(/^[-\s]+|[-\s]+$/g, '') || productCode(page) || name;
  return {
    id: 'sm-' + config.productId, brand, model, gender, sizes, sku: productCode(page),
    category: /сандал|sandali/i.test(name + text(page, '.breadcrumbs') + url) ? 'sandals' :
      /боти|ботуш/i.test(name) ? 'boots' : 'shoes',
    gallery: page.querySelectorAll('.product-img-box img[src*="900x900"]').map(img => img.getAttribute('src')),
  };
}

function sportenSviat(page, html, name) {
  if (!html.includes('var productAvailableForOrder=true;')) return;
  const info = sportsDescription(name, text(page, '[itemprop=brand]'), text(page, '.breadcrumb'));
  if (!info) return;
  const variants = Object.values(JSON.parse(html.match(/var combinations=(\{.*?\});/)?.[1] || '{}'));
  const available = variants.filter(v => v.quantity > 0 && Number(v.price) === 0);
  const size = v => v.attributes_values['4']?.trim().replace(/\s*(?:см|cm)$/i, ' cm')
    .replace(/(?: |\.)1\/3$/, '⅓').replace(/(?: |\.)2\/3$/, '⅔').replace(/ 1\/2$/, '.5')
    .replace(/^(\d+),5$/, '$1.5') || (info.category === 'wallets' ? 'one' : undefined);
  const sizes = unique(available.map(size));
  const soldOut = unique(variants.map(size)).filter(s => !sizes.includes(s));
  const id = page.querySelector('#product_page_product_id')?.getAttribute('value');
  if (!sizes.length || !/^\d+$/.test(id)) return;
  return {
    ...info, id: 'ss-' + id, sizes, soldOut,
    sku: page.querySelector('#product_reference span')?.getAttribute('content'),
    gallery: page.querySelectorAll('#thumbs_list_frame a').map(a => a.getAttribute('rel')?.match(/smallimage:\s*'([^']+)'/)?.[1]),
  };
}

export function readOffer(source, card, html) {
  const page = parse(html, pageOptions);
  if (!page.querySelector('h1')) return;
  const old = cents(page, source.detailOld || source.old);
  const price = cents(page, source.detailPrice || source.price);
  if (card.old !== old || card.price !== price) return;
  const name = text(page, 'h1');
  const details = source.details(page, html, name, card.url, card);
  if (!details?.model) return;
  const gallery = unique(details.gallery).slice(0, 4).map(url => localUrl(source, url, true));
  return { ...details, gallery: gallery.length ? gallery : [card.image], store: source.store,
    url: card.url, image: localUrl(source, details.image || card.image, true), price: price / 100, oldPrice: old / 100, discount: card.discount };
}

function nextPage(source, page, number) {
  const link = page.querySelector('link[rel=next], .pagination_next a[href]')?.getAttribute('href');
  if (!link) return;
  const next = new URL(link, source.url);
  const expected = source === daphne ? 'https://daphne.bg/index.php?route=product/special&page=' :
    source.url + (source === fashionHouse ? '?page=' : '?p=');
  if (next.href !== expected + number) throw new Error('Unexpected next page for ' + source.store);
  return next.href;
}

export async function scanListings(source, read) {
  const cards = new Map();
  let pages = 0;
  let url = source.url;
  while (url) {
    const html = await read(url);
    if (!html) throw new Error('Missing sale listing');
    const page = parse(html, pageOptions);
    const count = cards.size;
    for (const card of listings(source, page)) cards.set(card.url, card);
    pages++;
    // Some shops keep returning all earlier results even after the last page.
    if (cards.size === count) break;
    url = nextPage(source, page, pages + 1);
  }
  console.log(source.store, pages, 'pages,', cards.size, 'discounted listings');
  return [...cards.values()];
}

function listedOffer(source, card, previous, now) {
  if (!card.summary) return;
  const price = card.price / 100;
  const oldPrice = card.old / 100;
  const prior = previous.get(card.url);
  const age = now - Date.parse(prior?.sizesAt);
  if (prior?.id === card.summary.id && prior.sku === card.summary.sku && prior.price === price && prior.oldPrice === oldPrice &&
      prior.sizes.length && age >= 0 && age < 86400000) return { ...prior, category: card.summary.category };
  return { ...card.summary, store: source.store, url: card.url, image: card.image, price, oldPrice, discount: card.discount };
}

export async function collect(source, read, prior, now = Date.now()) {
  if (source.collect) return source.collect(source, read, prior, now);
  const cards = await scanListings(source, read);
  const previous = new Map(prior?.items.map(p => [p.url, p]));
  const offers = new Map();
  let checks = cards;
  if (source.summary) {
    // Verify every listing before the separate size refresh.
    for (const card of cards) {
      const offer = listedOffer(source, card, previous, now);
      if (offer) offers.set(card.url, offer);
    }
    checks = cards.filter(c => !c.summary);
  }
  for (const card of checks) {
    let html;
    try {
      html = await read(card.url);
    } catch (error) {
      throw Object.assign(new Error(error.message), { partial: [...offers.values()] });
    }
    offers.delete(card.url);
    if (!html) continue;
    try {
      const item = readOffer(source, card, html);
      if (!item || (card.summary && item.id !== card.summary.id)) continue;
      if (source.summary) item.sizesAt = new Date(now).toISOString();
      offers.set(card.url, item);
    } catch (error) {
      if (!(error instanceof SyntaxError) && !error.message.startsWith('Unexpected public URL')) throw error;
      console.warn('Skipped malformed product at', card.url);
    }
  }
  const unique = new Map();
  for (const card of cards) {
    const item = offers.get(card.url);
    if (item) unique.set(item.id, item);
  }
  return [...unique.values()];
}
