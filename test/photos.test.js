import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createPhotoCheck, inspectPhoto } from '../scripts/photos.js';
import { buildSnapshot, snapshotVersion } from '../scripts/snapshot.js';
import { sources } from '../scripts/catalog.js';

const source = sources[0];
const item = {
  store: source.store, id: 'sm-1', model: 'Run', brand: 'Nike', category: 'shoes', gender: 'men',
  url: 'https://www.sportmoda.bg/item.html', image: 'https://www.sportmoda.bg/front.jpg',
  gallery: ['https://www.sportmoda.bg/detail.jpg'], sizes: ['40'], oldPrice: 100, price: 60, discount: 40,
};
const other = { ...item, id: 'sm-2', url: 'https://www.sportmoda.bg/other.html',
  image: 'https://www.sportmoda.bg/missing.jpg', gallery: ['https://www.sportmoda.bg/missing.jpg'] };
const response = (bytes, type = 'image/jpeg', status = 200) =>
  new Response(bytes, { status, headers: { 'Content-Type': type } });

test('only decodable, non-empty product images pass the import check', async () => {
  const pattern = await sharp({ create: { width: 120, height: 100, channels: 3,
    noise: { type: 'gaussian', mean: 128, sigma: 60 } } }).jpeg().toBuffer();
  const white = await sharp({ create: { width: 120, height: 120, channels: 3, background: 'white' } }).jpeg().toBuffer();
  const pixel = await sharp(pattern).resize(1, 1).jpeg().toBuffer();
  assert.ok(await inspectPhoto(response(pattern)));
  for (const invalid of [response(white), response(pixel), response(pattern.subarray(0, 100)),
    response('Access denied'), response(pattern, 'text/html'), response(pattern, 'image/jpeg', 403)]) {
    assert.equal(await inspectPhoto(invalid), false);
  }
});

test('heart contrast is chosen once from the displayed corner, including portrait crops and padding', async () => {
  const picture = async (width, height, background, patch) => sharp({
    create: { width, height, channels: 3, background },
  }).composite([{ input: { create: { width: 64, height: 100, channels: 3, background: patch } },
    left: width - 64, top: 0 }]).jpeg().toBuffer();
  const dark = await picture(323, 375, 'white', 'black');
  const light = await picture(323, 375, 'black', 'white');
  assert.deepEqual(await inspectPhoto(response(dark), 'Daphne'), { darkCorner: true });
  assert.deepEqual(await inspectPhoto(response(light), 'FashionHouse'), { darkCorner: false });
  // A wide, contained photo leaves the heart entirely above the image.
  const wide = await picture(480, 200, 'white', 'black');
  assert.deepEqual(await inspectPhoto(response(wide), 'PUMA'), { darkCorner: false });
});

test('missing photos never pass from listings, failed checks or a legacy cached snapshot', async () => {
  const load = async () => [item, other, { ...other, image: '' }];
  const checkPhoto = async (_, url) => url === item.gallery[0] && { darkCorner: true };
  const options = { sources: [source], load, checkPhoto };
  const clean = await buildSnapshot(options);
  assert.deepEqual(clean.snapshot.offers, [{ ...item, image: item.gallery[0], darkCorner: true }]);
  assert.equal(clean.report[0].rejected, 2);
  const previous = [{ version: 2, checkedAt: new Date().toISOString(), offers: [other] }];
  for (const reuseRecent of [true, false]) {
    const result = await buildSnapshot({ ...options, previous, reuseRecent, load: async () => { throw Error('offline'); } });
    assert.deepEqual(result.snapshot.offers, []);
    assert.deepEqual(result.snapshot.checks, {});
    assert.equal(result.report[0].status, 'omitted');
  }
});

test('a code push populates missing cover contrast once and a scheduled run checks the photo again', async () => {
  const snapshot = { version: snapshotVersion, checkedAt: new Date().toISOString(), offers: [item] };
  let calls = 0;
  const options = { sources: [source], load: async () => [item], reuseRecent: true,
    checkPhoto: async () => { calls++; return { darkCorner: false }; } };
  const result = await buildSnapshot({ ...options, previous: [snapshot] });
  assert.equal(result.snapshot.offers[0].darkCorner, false);
  assert.equal(calls, 1);
  const previous = [{ ...snapshot, offers: result.snapshot.offers }];
  await buildSnapshot({ ...options, previous });
  assert.equal(calls, 1);
  await buildSnapshot({ ...options, previous, reuseRecent: false });
  assert.equal(calls, 2);
});

test('no fetch for placeholders, forbidden URLs, or more photos after the host denies access', async () => {
  const requests = [];
  const check = createPhotoCheck({
    request: async url => { requests.push(url); return response('blocked', 'text/html', 403); },
    rulesFor: async () => ({ isAllowed: url => url !== other.image, getCrawlDelay: () => 0 }),
  });
  assert.equal(await check(source, 'https://www.sportmoda.bg/no-image.jpg'), false);
  assert.equal(await check(source, 'https://www.sportmoda.bg/logo.jpg'), false);
  assert.equal(await check(source, other.image), false);
  const shirt = 'https://www.sportmoda.bg/nike-logo-tee.jpg';
  assert.equal(await check(source, shirt), false);
  assert.equal(await check(source, item.image), false);
  assert.equal(await check(source, item.gallery[0]), false);
  assert.deepEqual(requests, [shirt]);
});

test('a failed download exhausts only that photo’s unique alternatives without changing the catalog', async () => {
  const { photoSources } = await import('../src/catalog/photos.js');
  const { catalogData } = await import('../src/catalog/catalog.js');
  const p = { ...item, brandPhoto: 'https://brand.example/cover', gallery: [item.image, ...item.gallery] };
  const catalog = catalogData([p, other], '2026-01-03T00:00:00Z');
  const before = structuredClone(catalog);
  assert.deepEqual(photoSources(p), [p.brandPhoto, p.image, ...item.gallery]);
  assert.deepEqual(photoSources(item, item.gallery[0]), [item.gallery[0], item.image]);
  assert.deepEqual(photoSources(other), [other.image]);
  assert.deepEqual(catalog, before);
});

test('direct brand photos require exact Under Armour style and colour, including on a cached deploy', async () => {
  const { teamsport } = await import('../scripts/stores/teamsport.js');
  const image = 'https://cdn.sportdepot.bg/files/catalog/list/0000001-803_01.jpg';
  const p = { ...item, store: teamsport.store, stock: 'stores', id: 'at-1', sku: '0000001-803',
    brand: 'Under Armour', url: 'https://www.absolute-teamsport.bg/product/ua_0000001-803-basic.html?i=1',
    image, gallery: [image], darkCorner: true };
  const [front, pair] = teamsport.brandPhotos(p);
  assert.match(front, /\/0000001-803_DEFAULT\?/);
  assert.match(teamsport.brandPhotos({ ...p, category: 'tees', sku: '0000002-100' })[0], /\/V5-0000002-100_FC\?/);
  assert.deepEqual(teamsport.brandPhotos({ ...p, brand: 'Nike' }), []);
  assert.deepEqual(teamsport.brandPhotos({ ...p, sku: '0000001' }), []);
  const checked = [];
  const previous = [{ version: snapshotVersion, offers: [p], checkedAt: new Date().toISOString() }];
  const options = { sources: [teamsport], previous, reuseRecent: true, load: async () => [p],
    checkPhoto: async (_, url) => { checked.push(url); return url === pair && { darkCorner: false }; } };
  const fresh = await buildSnapshot(options);
  assert.deepEqual(checked, [front, pair]);
  assert.deepEqual(fresh.snapshot.offers, [{ ...p, brandPhoto: pair, darkCorner: false }]);
  previous[0].offers = fresh.snapshot.offers;
  checked.length = 0;
  await buildSnapshot(options);
  assert.deepEqual(checked, []);
  const fallback = await buildSnapshot({ ...options, reuseRecent: false, load: async () => previous[0].offers,
    checkPhoto: async (_, url) => url === image && { darkCorner: true } });
  assert.deepEqual(fallback.snapshot.offers, [p]);
  const missing = await buildSnapshot({ ...options, reuseRecent: false, checkPhoto: async () => false });
  assert.equal(missing.snapshot.offers.length, 0);
  previous[0].offers = [{ ...p, brandPhoto: pair.replace('-803', '-001') }];
  await assert.rejects(buildSnapshot(options), /Invalid product/);
});

test('bag and three-pack alternatives never cross colour variants', async () => {
  const { teamsport } = await import('../scripts/stores/teamsport.js');
  const views = (sku, category) => teamsport.brandPhotos({ brand: 'Under Armour', sku, category });
  assert.ok(views('0000003-001', 'bags').some(url => url.includes('0000003-001_FSF?')));
  const pack = views('0000004-003', 'otherClothing')[0];
  assert.ok(new URL(pack).pathname.includes('0000004-003'));
  assert.ok(!views('0000004-001', 'otherClothing').includes(pack));
});

test('a missing Scene7 view permits another view while an actual access denial stops the host', async () => {
  const { teamsport } = await import('../scripts/stores/teamsport.js');
  const ua = { brand: 'Under Armour', sku: '0000001-803', category: 'shoes' };
  const [front, pair] = teamsport.brandPhotos(ua);
  const calls = [];
  const check = createPhotoCheck({
    request: async url => {
      calls.push(url);
      return new Response(url === front ? 'Unable to find image' : 'Access denied', {
        status: 403, headers: { 'Content-Type': 'text/plain', 'Content-Length': url === front ? '20' : '13' },
      });
    },
    rulesFor: async () => ({ isAllowed: () => true, getCrawlDelay: () => 0 }),
  });
  const unrelated = { ...ua, sku: '0000001-123' };
  assert.equal(await check(teamsport, front, unrelated), false);
  assert.equal(await check(teamsport, front, ua), false);
  assert.equal(await check(teamsport, pair, ua), false);
  assert.equal(await check(teamsport, teamsport.brandPhotos(unrelated)[0], unrelated), false);
  assert.deepEqual(calls, [front, pair]);
});
