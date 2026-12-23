import { priceWindow, shopDate } from '../src/catalog/prices.js';

// Listing IDs are store-specific. Distinguish variants and do not transfer a
// previous price to a new SKU if a retailer reuses the listing ID.
const key = p => JSON.stringify([p.store, p.id, p.sku || p.url]);

export function priceArchive(snapshots, previous = {}, now = Date.now()) {
  const records = new Map();
  function record(id, time, price) {
    if (!Number.isSafeInteger(time) || time <= now - priceWindow || time > now ||
        !Number.isSafeInteger(price) || price <= 0) return;
    if (!records.has(id)) records.set(id, new Map());
    records.get(id).set(time, price);
  }
  for (const [id, series] of Object.entries(previous)) {
    for (const [time, price] of series) record(id, time, price);
  }
  for (const snapshot of snapshots) {
    for (const item of snapshot.offers) {
      // A cached store retains its real observation time even on a new build.
      const date = snapshot.checks?.[item.store] || snapshot.checkedAt;
      record(key(item), Date.parse(date), Math.round(item.price * 100));
    }
  }

  // Retain every intraday change and both ends of a flat day. This keeps
  // a price inside the rolling window even when a long run began before it.
  const days = new Map();
  function dateOf(time) {
    if (!days.has(time)) days.set(time, shopDate(time));
    return days.get(time);
  }
  const archive = {};
  for (const [id, entries] of records) {
    const points = [...entries].sort((a, b) => a[0] - b[0]);
    archive[id] = points.filter(([time, price], i) => !i || i === points.length - 1 ||
      points[i - 1][1] !== price || points[i + 1][1] !== price ||
      dateOf(time) !== dateOf(points[i - 1][0]) || dateOf(time) !== dateOf(points[i + 1][0]));
  }
  return archive;
}

// A paused seller can still appear in a restored archive and earlier snapshots.
// Keep the history of temporarily missing offers only for enabled sellers.
export function activeHistory(archive, sources) {
  const active = new Set(sources.map(source => source.store));
  return Object.fromEntries(Object.entries(archive).filter(([id]) => active.has(JSON.parse(id)[0])));
}

export function publicOffers(snapshot, archive) {
  return snapshot.offers.map(({ sizeChecks, ...p }) => {
    const latest = Date.parse(snapshot.checks[p.store]);
    const history = archive[key(p)]?.filter(([time]) => time <= latest);
    return { ...p, history };
  });
}
