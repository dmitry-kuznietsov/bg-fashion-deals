import { sortSizes } from '../../catalog/catalog.js';

export const sizeRange = product => sortSizes([...product.sizes, ...(product.soldOut || [])]);

// Price fields also accept the decimal comma used in Bulgarian and Russian.
function parsePrice(value) {
  const text = String(value).trim().replace(',', '.');
  return /^\d{1,6}(\.\d{1,2})?$/.test(text) ? Number(text) : NaN;
}

function percentage(price, oldPrice) {
  const full = Math.round(oldPrice * 100);
  return Math.round(100 * (full - Math.round(price * 100)) / full);
}

// Store only editable fields that differ from the original catalogue. Photos,
// classification and price history always come from the bundled product.
export function makeEdit(base, fields) {
  const model = typeof fields.model === 'string' ? fields.model.trim() : '';
  if (!model || model.length > 64) return { error: 'nameError' };
  const price = parsePrice(fields.price);
  const oldPrice = parsePrice(fields.oldPrice);
  if (!(oldPrice > price && price > 0)) return { error: 'priceError' };
  const discount = percentage(price, oldPrice);
  if (discount < 1 || discount > 99) return { error: 'discountError' };
  const sizes = sizeRange(base).filter(size => Array.isArray(fields.sizes) && fields.sizes.includes(size));
  if (!sizes.length) return { error: 'sizeError' };

  const edit = {};
  if (model !== base.model) edit.model = model;
  if (price !== base.price) edit.price = price;
  if (oldPrice !== base.oldPrice) edit.oldPrice = oldPrice;
  if (fields.hidden === true) edit.hidden = true;
  if (sizes.length !== base.sizes.length || sizes.some(size => !base.sizes.includes(size))) edit.sizes = sizes;
  return { edit };
}

export function restoreEdits(raw, products) {
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return {}; }
  if (!parsed || typeof parsed !== 'object') return {};
  const edits = {};
  for (const product of products) {
    const patch = parsed[product.id];
    if (!patch) continue;
    const { edit } = makeEdit(product, { ...product, ...patch });
    if (edit && Object.keys(edit).length) edits[product.id] = edit;
  }
  // An older catalogue may have contained different products.
  if (products.length && products.every(p => edits[p.id]?.hidden)) {
    const id = products[0].id;
    delete edits[id].hidden;
    if (!Object.keys(edits[id]).length) delete edits[id];
  }
  return edits;
}

export function applyEdit(base, edit) {
  if (!edit) return base;
  const item = { ...base, ...edit };
  if (edit.sizes) item.soldOut = sizeRange(base).filter(size => !item.sizes.includes(size));
  if (edit.price || edit.oldPrice) item.discount = percentage(item.price, item.oldPrice);
  if (edit.price && base.history?.length) {
    const [lastTime] = base.history.at(-1);
    item.history = [...base.history.slice(0, -1), [lastTime, Math.round(item.price * 100)]];
  }
  return item;
}
