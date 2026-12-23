import { normalizeOffer } from './normalize.js';
import { distinctOffers } from './duplicates.js';
import { localUrl } from './catalog.js';
import { withPhotos } from './photos.js';
import { translations } from '../src/i18n/index.js';

const day = 24 * 60 * 60 * 1000;
export const snapshotVersion = 4;

export function validateStore(source, items) {
  if (!items.length || new Set(items.map(p => p.id)).size !== items.length ||
      new Set(items.map(p => p.url)).size !== items.length) throw new Error('Empty or duplicate results');
  for (const p of items) {
    const old = Math.round(p.oldPrice * 100);
    const price = Math.round(p.price * 100);
    const puma = source.prefix === 'pu';
    const validId = puma ? /^[A-Z0-9]{6,9}_[A-Z0-9]{2}$/.test(p.sku) &&
      p.id === 'pu-' + p.sku.replace('_', '-') && p.url?.endsWith('/' + p.sku.replace('_', '?swatch=')) :
      new RegExp('^' + source.prefix + '-\\d+$').test(p.id);
    const listing = source.prefix === 'at'
      ? p.stock === 'stores' && p.url?.endsWith('?i=' + p.id.slice(3)) && p.url.includes('_' + p.sku + '-') &&
        p.image?.includes('/' + p.sku + '_')
      : (puma || source.summary) && p.stock === 'listing';
    if (p.store !== source.store || !validId || puma !== (p.reference === 'rrp') ||
        !p.brand || !p.model || !['men', 'women', 'kids', 'unisex'].includes(p.gender) ||
        !Object.values(translations).every(t => Object.hasOwn(t, p.category)) ||
        !Number.isSafeInteger(price) || !Number.isSafeInteger(old) || !(old > price && price > 0) ||
        p.discount !== Math.round(100 * (old - price) / old) || p.discount < 1 ||
        !Array.isArray(p.sizes) || ((source.prefix === 'at' || !p.sizes.length) && !listing) || p.sizes.some(s => !s || p.soldOut?.includes(s)) ||
        !Array.isArray(p.gallery) || !p.gallery.length || !p.url || !p.image ||
        localUrl(source, p.url) !== p.url ||
        (p.brandPhoto !== undefined && !source.brandPhotos?.(p).includes(p.brandPhoto)) ||
        [p.image, ...p.gallery].some(url => !url || localUrl(source, url, true) !== url)) {
      throw new Error('Invalid product, price or availability');
    }
  }
}

function previousBatch(source, snapshots, now) {
  const batches = [];
  for (const snapshot of snapshots) {
    const date = snapshot.checks?.[source.store] || snapshot.checkedAt;
    const age = now - Date.parse(date);
    if (!(age >= 0 && age < day)) continue;
    const items = snapshot.offers.filter(p => p.store === source.store && p.image && p.gallery?.length);
    if (items.length) batches.push({ date, items, photosVerified: snapshot.version === snapshotVersion, sized: snapshot.sized });
  }
  return batches.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
}

// Each shop verifies photos as soon as its sale pages have been checked.
export async function buildSnapshot({ sources, load, previous = [], now = Date.now(), reuseRecent = false, checkPhoto, enrich }) {
  async function collectBatch(source) {
    const prior = previousBatch(source, previous, now);
    if (reuseRecent && prior && now - Date.parse(prior.date) < day / 4) {
      return { ...prior, status: 'recent' };
    }
    try {
      const data = await load(source, prior, now);
      const items = data.filter(p => p.image && p.gallery?.length);
      if (data.length && !items.length) return { status: 'omitted', rejected: data.length, error: 'No product images' };
      validateStore(source, items);
      return { items, date: new Date(now).toISOString(), status: 'verified', rejected: data.length - items.length };
    } catch (error) {
      // If the first long crawl stopped partway, keep only the offers already verified.
      // Prefer a more complete recent batch without changing its original timestamp.
      if (error.partial?.length > (prior?.items.length || 0)) {
        try {
          validateStore(source, error.partial);
          return { items: error.partial, date: new Date(now).toISOString(), status: 'partial', error: error.message };
        } catch { /* Never publish an invalid partial batch. */ }
      }
      return { ...prior, status: prior ? 'cached' : 'omitted', error: error.message };
    }
  }

  const results = await Promise.all(sources.map(async source => {
    const batch = await collectBatch(source);
    if (enrich && (batch.status === 'verified' || (batch.status === 'recent' && !batch.sized))) {
      try {
        const updated = await enrich(source, batch.items, previousBatch(source, previous, now), now, batch.status === 'recent');
        validateStore(source, updated);
        batch.items = updated;
      } catch (error) {
        console.warn(source.store, 'keeping original listings after size check:', error.message);
      }
    }
    if (!batch.items || !checkPhoto) return batch;
    const verified = batch.status === 'recent' && batch.photosVerified;
    // Apply the same gate to failed, partial and legacy cached imports before publishing.
    validateStore(source, batch.items);
    const items = await withPhotos(source, batch.items, checkPhoto, verified);
    // A code-only deploy can still use a recent verified batch when a host is
    // unavailable during the one-time collection of contrast data.
    if (verified && !items.length) return batch;
    const rejected = (batch.rejected || 0) + batch.items.length - items.length;
    if (!items.length) return { status: 'omitted', rejected, error: 'No usable photos' };
    return { ...batch, items, rejected };
  }));

  const offers = [];
  const checks = {};
  const report = [];
  for (const [i, batch] of results.entries()) {
    const source = sources[i];
    if (batch.items) {
      batch.items = batch.items.map(normalizeOffer).filter(Boolean);
      if (!batch.items.length) {
        batch.items = undefined;
        batch.status = 'omitted';
        batch.error = 'No supported variants';
      }
    }
    const raw = batch.items?.length || 0;
    if (batch.items) batch.items = distinctOffers(batch.items);
    report.push({ store: source.store, status: batch.status, count: batch.items?.length || 0,
      duplicates: raw - (batch.items?.length || 0), withSizes: batch.items?.filter(p => p.sizes.length).length || 0,
      checkedAt: batch.date, error: batch.error, rejected: batch.rejected || 0 });
    if (!batch.items) continue;
    validateStore(source, batch.items);
    checks[source.store] = batch.date;
    offers.push(...batch.items);
  }
  const checkedAt = Object.values(checks).sort()[0];
  return { snapshot: { checkedAt, checks, offers }, report };
}
