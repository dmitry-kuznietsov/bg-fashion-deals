import { mkdir, readFile, rename, writeFile, appendFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import robotsParser from 'robots-parser';
import { activeHistory, priceArchive, publicOffers } from './history.js';
import { sportSizes, pumaSizes } from './variants.js';
import { collect, sources } from './catalog.js';
import { createPhotoCheck } from './photos.js';
import { buildSnapshot, snapshotVersion } from './snapshot.js';

// Keep manual runs and CI invocations offline while collection is paused.
const collectionPaused = true;
if (collectionPaused) {
  console.log('DealPoint collection is paused. No shop requests or snapshot changes.');
  process.exit(0);
}

const agent = 'DealPoint';
const userAgent = agent + '/1.0 (+https://dmitry-kuznietsov.github.io/bg-fashion-deals/)';
const destination = new URL('../src/data/catalog.json', import.meta.url);
const historyFile = new URL('../public/price-history.json', import.meta.url);
const cache = new URL('../.dealhub-cache/catalog.json', import.meta.url);

async function get(url, type, signal) {
  const response = await fetch(url, {
    redirect: 'manual', signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    headers: { 'User-Agent': userAgent },
  });
  if (type === 'text/plain' && response.status === 404) {
    await response.body?.cancel();
    return '';
  }
  if (type === 'text/html' && [301, 302, 303, 307, 308, 404, 410].includes(response.status)) {
    await response.body?.cancel();
    return null;
  }
  const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!response.ok || contentType !== type) {
    await response.body?.cancel();
    const error = new Error('Unexpected response (HTTP ' + response.status + ', ' + contentType + ')');
    error.transient = [500, 502, 503, 504].includes(response.status);
    throw error;
  }
  const body = await response.text();
  if (!body || /<title>[^<]*(?:just a moment|security verification|captcha|one moment)/i.test(body)) {
    throw new Error('Access check or empty page');
  }
  return body;
}

const ruleCache = new Map();
function rulesFor(url) {
  const robots = new URL('/robots.txt', url).href;
  if (!ruleCache.has(robots)) {
    ruleCache.set(robots, get(robots, 'text/plain', AbortSignal.timeout(30000))
      .then(text => robotsParser(robots, text))
      .catch(error => { throw Object.assign(error, { restricted: true }); }));
  }
  return ruleCache.get(robots);
}

const checkPhoto = createPhotoCheck({
  rulesFor,
  request: url => fetch(url, {
    redirect: 'manual', signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': userAgent, Accept: 'image/webp,image/jpeg,image/png,image/avif' },
  }),
});

async function reader(source) {
  const signal = AbortSignal.timeout(21 * 60 * 1000);
  if (source.photoOrigin) await rulesFor(source.photoOrigin);
  const rules = await rulesFor(source.url);
  const delay = Math.max(2, rules.getCrawlDelay(agent) || 0) * 1000;
  let next = Date.now() + delay;
  return async url => {
    if (!rules.isAllowed(url, agent)) throw new Error('Restricted path');
    await pause(Math.max(0, next - Date.now()), undefined, { signal });
    next = Date.now() + delay;
    try {
      return await get(url, 'text/html', signal);
    } catch (error) {
      if (!error.transient && error.name !== 'TimeoutError' && error.message !== 'fetch failed') throw error;
      await pause(Math.max(delay, 5000), undefined, { signal });
      next = Date.now() + delay;
      return get(url, 'text/html', signal);
    }
  };
}

async function refresh(source, prior, now) {
  return collect(source, await reader(source), prior, now);
}

async function enrich(source, items, prior, now, initial) {
  if (source.prefix === 'ss') return sportSizes(source, items, await reader(source), now, initial);
  if (source.prefix === 'pu') return pumaSizes(source, items, await reader(source), prior, now, initial);
  return items;
}

async function restoreHistory() {
  if (previous[0].archive) return previous[0].archive;
  try {
    return JSON.parse(await readFile(historyFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    if (!ci) return {};
  }
  // Recover the published archive if the Actions cache was evicted.
  const response = await fetch('https://dmitry-kuznietsov.github.io/bg-fashion-deals/price-history.json',
    { signal: AbortSignal.timeout(30000) });
  if (response.status === 404) return {};
  if (!response.ok) throw new Error('Cannot restore published price history: ' + response.status);
  return response.json();
}

async function save(file, snapshot) {
  const temp = new URL(file.href + '.tmp');
  await writeFile(temp, JSON.stringify(snapshot) + '\n');
  await rename(temp, file);
}

const ci = process.argv.includes('--ci');
const previous = [JSON.parse(await readFile(destination, 'utf8'))];
if (ci) {
  try {
    const saved = JSON.parse(await readFile(cache, 'utf8'));
    if (Array.isArray(saved.offers)) previous.unshift(saved);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Ignoring unreadable catalogue cache');
  }
}

const push = ci && process.env.GITHUB_EVENT_NAME === 'push';
const { snapshot, report } = await buildSnapshot({
  sources, load: refresh, previous, checkPhoto, enrich, reuseRecent: push && previous[0].version === snapshotVersion,
});

const summary = ['### DealPoint', '', '| Store | State | Offers | With sizes | Duplicates | Excluded without photo | Last check (UTC) |', '|---|---|---:|---:|---:|---:|---|'];
for (const row of report) {
  console.log(row.store, row.status, row.count, row.checkedAt || '-', row.error || '');
  console.log(row.store, 'with sizes:', row.withSizes, 'duplicates:', row.duplicates);
  if (row.rejected) console.log(row.store, 'excluded without photo:', row.rejected);
  if (ci && row.error) console.warn('::warning::' + row.store + ' refresh failed. State ' + row.status);
  summary.push('| ' + [row.store, row.status, row.count, row.withSizes, row.duplicates, row.rejected, row.checkedAt || '—'].join(' | ') + ' |');
}
if (ci && process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, summary.join('\n') + '\n');
}

// A scheduled run with no verified sources must never replace a working deployment.
if (!snapshot.offers.length || (!push && !report.some(row => row.status === 'verified'))) {
  throw new Error('No shop verified. Keeping the last successful catalogue.');
}
snapshot.version = snapshotVersion;
snapshot.sized = true;
const sneakers = snapshot.offers.filter(p => p.category === 'shoes' && ['men', 'unisex'].includes(p.gender));
console.log('Men sneakers with sizes:', sneakers.filter(p => p.sizes.length).length, '/', sneakers.length);
const archive = activeHistory(priceArchive([...previous, snapshot], await restoreHistory()), sources);
await save(historyFile, archive);
await save(destination, { ...snapshot, offers: publicOffers(snapshot, archive) });
if (ci) {
  await mkdir(new URL('.', cache), { recursive: true });
  await save(cache, { ...snapshot, archive });
}
