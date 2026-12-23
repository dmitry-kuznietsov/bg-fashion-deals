import { setTimeout as pause } from 'node:timers/promises';
import sharp from 'sharp';
import { localUrl } from './catalog.js';
import { isPortrait } from '../src/catalog/photos.js';

const maxBytes = 6 * 1024 * 1024;
const placeholder = /(?:^|\/)(?:placeholder|no[-_]?image|no[-_]?photo|image[-_]?missing|spacer|transparent|logo)(?:[-_]\d+x\d+)?(?:\.[a-z0-9]+)?(?:\/|$)/i;
const blocked = new Set([401, 403, 429]);

// Project the heart's area on the 323 × 375 tile back onto the image. Match the
// portrait crop and the padded product shots in OfferGrid.css, before hover zoom.
function darkCorner(pixels, width, height, portrait) {
  const scale = portrait ? Math.max(323 / width, 375 / height) : Math.min(284 / width, 336 / height);
  const w = width * scale;
  const h = height * scale;
  const left = (323 - w) / 2;
  const top = (375 - h) * (portrait ? .24 : .5);
  const samples = [];
  for (let y = 20; y <= 44; y += 6) {
    for (let x = 279; x <= 303; x += 6) {
      const col = Math.floor((x - left) * 48 / w);
      const row = Math.floor((y - top) * 48 / h);
      samples.push(col < 0 || col >= 48 || row < 0 || row >= 48 ? 243 : pixels[row * 48 + col]);
    }
  }
  // One colour for the entire outline, even over patterns or a sharp edge.
  return samples.sort((a, b) => a - b)[12] < 120;
}

// A non-empty URL or successful HEAD request does not guarantee a usable photograph.
export async function inspectPhoto(response, store) {
  const type = response.headers.get('content-type')?.split(';')[0].trim();
  if (response.status !== 200 || !/^image\/(?:jpeg|png|webp|avif)$/i.test(type) ||
      Number(response.headers.get('content-length')) > maxBytes || !response.body) {
    await response.body?.cancel();
    return false;
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > maxBytes) return false;
    chunks.push(chunk);
  }
  if (!length) return false;
  try {
    const photo = sharp(Buffer.concat(chunks), { limitInputPixels: 24000000, failOn: 'warning' });
    const { width, height, format } = await photo.metadata();
    if (width < 64 || height < 64 || !['jpeg', 'png', 'webp', 'heif'].includes(format)) return false;
    const pixels = await photo.resize(48, 48, { fit: 'fill' }).flatten({ background: 'white' })
      .greyscale().raw().toBuffer();
    if (Math.max(...pixels) - Math.min(...pixels) < 5) return false;
    return { darkCorner: darkCorner(pixels, width, height, isPortrait(store)) };
  } catch {
    return false;
  }
}

export function createPhotoCheck({ request, rulesFor }) {
  const hosts = new Map();
  const checked = new Map();

  async function check(url, store) {
    const { origin, pathname } = new URL(url);
    if (placeholder.test(pathname)) return false;
    const host = hosts.get(origin) || { next: 0, stopped: false, failures: 0 };
    hosts.set(origin, host);
    if (host.stopped) return false;
    try {
      const rules = await rulesFor(url);
      if (!rules.isAllowed(url, 'DealPoint')) return false;
      const delay = Math.max(origin === 'https://images.puma.com' ? 150 : 260,
        (rules.getCrawlDelay('DealPoint') || 0) * 1000);
      const at = Math.max(host.next, Date.now());
      host.next = at + delay;
      if (at > Date.now()) await pause(at - Date.now());
      if (host.stopped) return false;
      const response = await request(url);
      // Scene7 uses this exact response for a missing asset. A challenge,
      // permission error or rate limit still stops all checks on this host.
      if (origin === 'https://underarmour.scene7.com' && response.status === 403 &&
          response.headers.get('content-type')?.split(';')[0] === 'text/plain' &&
          response.headers.get('content-length') === '20' &&
          await response.clone().text() === 'Unable to find image') {
        await response.body?.cancel();
        return false;
      }
      if (blocked.has(response.status)) {
        host.stopped = true;
        console.warn('Photo access denied:', origin, response.status);
      }
      const info = await inspectPhoto(response, store);
      host.failures = 0;
      return info;
    } catch (error) {
      if (++host.failures >= 3 || error.restricted) {
        host.stopped = true;
        console.warn('Photo checks stopped:', origin, error.message);
      }
      return false;
    }
  }

  return (source, url, product) => {
    // Listing URLs remain restricted to the retailer. Manufacturer URLs must
    // be generated from this exact offer, never taken from retailer HTML.
    if (!url || (product ? !source.brandPhotos?.(product).includes(url) : localUrl(source, url, true) !== url)) return false;
    if (!checked.has(url)) checked.set(url, check(url, source.store));
    return checked.get(url);
  };
}

// A verified alternate product photo can replace a missing cover. Never substitute a logo.
export async function withPhotos(source, items, check, reuseVerified = false) {
  const result = Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      const { brandPhoto, ...item } = items[index];
      const views = source.brandPhotos?.(item) || [];
      const recent = reuseVerified && typeof item.darkCorner === 'boolean';
      if (recent && (!views.length || views.includes(brandPhoto))) {
        result[index] = items[index];
        continue;
      }
      for (const url of views) {
        const info = await check(source, url, item);
        if (!info) continue;
        result[index] = { ...item, brandPhoto: url, darkCorner: info.darkCorner };
        break;
      }
      if (result[index]) continue;
      if (recent) {
        result[index] = item;
        continue;
      }
      const candidates = [...new Set([item.image, ...item.gallery])].filter(Boolean);
      for (const image of candidates) {
        const info = await check(source, image);
        if (!info) continue;
        const gallery = image === item.image ? item.gallery : item.gallery.slice(item.gallery.indexOf(image));
        result[index] = { ...item, image, gallery, darkCorner: info.darkCorner };
        break;
      }
    }
  }
  // Limit in-flight asset requests independently for each shop. Product HTML is sequential.
  await Promise.all([worker(), worker()]);
  return result.filter(Boolean);
}
