import { readOffer } from './catalog.js';
import { pumaPage } from './stores/puma.js';
import { department } from '../src/catalog/categories.js';

const day = 86400000;
const sameOffer = (a, b) => a && a.id === b.id && a.sku === b.sku && a.url === b.url &&
  a.price === b.price && a.oldPrice === b.oldPrice;

export async function sportSizes(source, items, read, now, initial) {
  const results = new Map(items.map(item => [item.id, item]));
  // Check unsized products first, then renew the oldest measurements.
  const priority = p => p.category === 'shoes' && ['men', 'unisex'].includes(p.gender) ? 0 : 1;
  const checkedAt = new Date(now).toISOString();
  const queue = items.filter(p => p.sizesAt !== checkedAt).sort((a, b) =>
    (Date.parse(a.sizesAt) || 0) - (Date.parse(b.sizesAt) || 0) || priority(a) - priority(b));
  for (const item of queue.slice(0, initial ? 185 : 380)) {
    try {
      const html = await read(item.url);
      const card = { ...item, price: Math.round(item.price * 100), old: Math.round(item.oldPrice * 100) };
      const detail = html && readOffer(source, card, html);
      if (detail && detail.id === item.id && (!item.sku || !detail.sku || item.sku === detail.sku)) {
        results.set(item.id, { ...detail, sku: detail.sku || item.sku, sizesAt: checkedAt,
          ...(initial && { image: item.image, darkCorner: item.darkCorner }) });
      } else {
        results.delete(item.id);
      }
    } catch (error) {
      if (error instanceof SyntaxError) continue;
      console.warn(source.store, 'stopped detail checks:', error.message);
      break;
    }
  }
  return [...results.values()];
}

const preferred = ['42', '43', '41', '44', '40', '45', '42.5', '44.5', '39'];
const rotations = [['outlet/men'], ['outlet/women'], ['outlet/kids'], ['men/sale', 'women/sale', 'kids/sale']];

function pumaSize(label, category, group) {
  if (label === 'One Size') return 'one';
  if (group === 'kids' && department(category) === 'clothing' && Number(label) >= 62) return label + ' cm';
  return label;
}

// The size chart lists possible measurements, not available stock. Only the exact
// colour returned by a single active size filter at the same EUR price qualifies.
export async function pumaSizes(source, items, read, prior, now, initial) {
  const old = new Map(prior?.items.map(p => [p.id, p]));
  const indexed = new Map(items.map(p => [p.id, p]));
  const evidence = new Map();
  for (const item of items) {
    const prev = old.get(item.id);
    const entries = sameOffer(prev, item) ? Object.entries(prev.sizeChecks || {}) : [];
    evidence.set(item.id, new Map(entries.filter(([, date]) => now >= date && now - date < day)));
  }

  const paths = initial ? ['outlet/men', 'men/sale'] : rotations[Math.floor(now / (day / 4)) % 4];
  let pages = 0;
  try {
    for (const path of paths) {
      const group = path.startsWith('outlet/') ? path.split('/')[1] : path.split('/')[0];
      const url = source.url.replace(/outlet$/, path);
      const { sizes } = pumaPage(await read(url), group, 1);
      const labels = initial ? preferred.filter(s => sizes.includes(s)) : sizes;
      for (const label of labels) {
        if (!/^(?:\d+(?:\.5)?|XXS|XS|S|M|L|XL|XXL|[3-6]XL|One Size)$/.test(label)) continue;
        const code = label === 'One Size' ? 'osfa' : label.toLowerCase().replace('.', '_');
        let last = 1;
        // A sale filter cannot invalidate sizes from the separate outlet.
        const prefix = path + ':';
        for (let number = 1; number <= last; number++) {
          const query = '?filter_size_facet=%3E' + code + (number > 1 ? '&page=' + number : '');
          const html = await read(url + query);
          if (!html) break;
          let result;
          try {
            result = pumaPage(html, group, number, code);
          } catch (error) {
            if (!error.message.startsWith('Unexpected PUMA page')) throw error;
            break;
          }
          if (number === 1) last = result.last;
          pages++;
          for (const hit of result.offers) {
            const item = indexed.get(hit.id);
            if (!sameOffer(item, hit)) continue;
            const size = pumaSize(label, item.category, group);
            evidence.get(item.id).set(prefix + size, now);
          }
          if (number === last) {
            for (const item of items) {
              const key = prefix + pumaSize(label, item.category, group);
              const sizes = evidence.get(item.id);
              if (sizes.get(key) !== now) sizes.delete(key);
            }
          }
        }
      }
    }
  } catch (error) {
    console.warn('PUMA size checks stopped:', error.message);
  }
  console.log('PUMA', pages, 'confirmed size pages');
  return items.map(item => {
    const matches = evidence.get(item.id);
    return { ...item,
      sizes: [...new Set([...matches.keys()].map(key => key.split(':').at(-1)))],
      sizeChecks: Object.fromEntries(matches),
      sizesAt: matches.size ? new Date(Math.min(...matches.values())).toISOString() : undefined };
  });
}
