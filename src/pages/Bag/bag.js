export const limit = 99;
export const promoCode = 'POINT10';
export const deliveryOptions = { pickup: 0, courier: 4.9 };
export const paymentOptions = ['card', 'cash'];

export const emptyBag = { lines: [], promo: '', delivery: 'pickup', orders: [] };
const validQuantity = n => Number.isInteger(n) && n > 0 && n <= limit;
const amount = n => Number.isFinite(n) && n >= 0;
const same = (line, id, size) => line.id === id && line.size === size;

function validOrder(order) {
  return typeof order?.id === 'string' && Number.isFinite(Date.parse(order.createdAt)) &&
    Object.hasOwn(deliveryOptions, order.delivery) && paymentOptions.includes(order.payment) &&
    [order.total, order.shipping, order.discount].every(amount) &&
    Array.isArray(order.items) && order.items.length > 0 && order.items.every(item =>
      item && [item.id, item.brand, item.model, item.size].every(field => typeof field === 'string') &&
      validQuantity(item.quantity) && amount(item.price));
}

export function restoreBag(text) {
  let bag;
  try { bag = JSON.parse(text); } catch { return emptyBag; }
  if (!bag || typeof bag !== 'object') return emptyBag;
  const lines = [];
  if (Array.isArray(bag.lines)) {
    for (const line of bag.lines) {
      if (typeof line?.id !== 'string' || typeof line.size !== 'string' || !validQuantity(line.quantity)) continue;
      const { id, size, quantity } = line;
      if (!lines.some(l => same(l, id, size))) lines.push({ id, size, quantity });
    }
  }
  return {
    lines,
    promo: lines.length && bag.promo === promoCode ? promoCode : '',
    delivery: lines.length && Object.hasOwn(deliveryOptions, bag.delivery) ? bag.delivery : 'pickup',
    orders: Array.isArray(bag.orders) ? bag.orders.filter(validOrder) : [],
  };
}

export function available(product, size) {
  return Boolean(product?.sizes.includes(size) && !product.soldOut?.includes(size) && amount(product.price));
}

// Live lines only reference variants. Placed orders retain the prices and names at checkout.
export function reconcile(bag, catalog) {
  const lines = bag.lines.filter(line => available(catalog.get(line.id), line.size));
  if (lines.length === bag.lines.length) return bag;
  return lines.length ? { ...bag, lines } : { ...emptyBag, orders: bag.orders };
}

export function change(bag, id, size, difference) {
  const line = bag.lines.find(l => same(l, id, size));
  const quantity = (line?.quantity ?? 0) + difference;
  if (line && quantity === 0) {
    const lines = bag.lines.filter(l => l !== line);
    return lines.length ? { ...bag, lines } : { ...emptyBag, orders: bag.orders };
  }
  if (!validQuantity(quantity)) return bag;
  const next = { id, size, quantity };
  return { ...bag, lines: line ? bag.lines.map(l => l === line ? next : l) : [...bag.lines, next] };
}

export function summarize(bag, catalog) {
  const items = bag.lines.map(line => {
    const product = catalog.get(line.id);
    return { ...line, product, cents: Math.round(product.price * 100) * line.quantity };
  });
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const cents = items.reduce((sum, item) => sum + item.cents, 0);
  const discount = bag.promo === promoCode ? Math.round(cents / 10) : 0;
  const shipping = count ? deliveryOptions[bag.delivery] : 0;
  return {
    items, count, subtotal: cents / 100, discount: discount / 100, shipping,
    total: (cents - discount + Math.round(shipping * 100)) / 100,
  };
}

export function placeOrder(bag, catalog, payment) {
  const current = reconcile(bag, catalog);
  if (!bag.lines.length || current !== bag || !paymentOptions.includes(payment)) return;
  const { items, total, shipping, discount } = summarize(current, catalog);
  const createdAt = new Date().toISOString();
  const order = {
    id: 'DP-' + createdAt.slice(2, 10).replaceAll('-', '') + '-' + String(bag.orders.length + 1).padStart(3, '0'),
    createdAt,
    total, shipping, discount, delivery: bag.delivery, payment,
    items: items.map(({ id, size, quantity, product: { brand, model, price } }) =>
      ({ id, brand, model, size, quantity, price })),
  };
  return { ...emptyBag, orders: [order, ...bag.orders] };
}
