import { useState, useMemo, useEffect } from 'react';
import { read, write } from '../../app/storage.js';
import { available, change, deliveryOptions, limit, placeOrder, promoCode, reconcile, restoreBag, summarize } from './bag.js';

const key = 'dealpoint-demo-bag-v1';

export function useBag(products) {
  const catalog = useMemo(() => new Map(products.map(product => [product.id, product])), [products]);
  const [stored, setBag] = useState(() => restoreBag(read(key)));
  const bag = useMemo(() => reconcile(stored, catalog), [stored, catalog]);
  const totals = useMemo(() => summarize(bag, catalog), [bag, catalog]);

  useEffect(() => {
    if (stored !== bag) setBag(bag);
    write(key, JSON.stringify(bag));
  }, [stored, bag]);

  function quantity(id, size) {
    return bag.lines.find(line => line.id === id && line.size === size)?.quantity ?? 0;
  }

  function add(product, size, amount = 1) {
    if (!available(catalog.get(product.id), size) || !Number.isInteger(amount) ||
        amount < 1 || quantity(product.id, size) + amount > limit) return false;
    setBag(prev => change(prev, product.id, size, amount));
    return true;
  }

  function applyPromo(code) {
    if (code.trim().toUpperCase() !== promoCode || !bag.lines.length) return false;
    setBag(prev => ({ ...prev, promo: promoCode }));
    return true;
  }

  function submit(payment) {
    const next = placeOrder(bag, catalog, payment);
    if (!next) return;
    setBag(next);
    return next.orders[0];
  }

  return {
    ...totals, orders: bag.orders, delivery: bag.delivery, promo: bag.promo, limit,
    quantity, add, applyPromo, submit,
    removePromo() { setBag(prev => ({ ...prev, promo: '' })); },
    decrement({ id, size }) {
      if (quantity(id, size) > 1) setBag(prev => change(prev, id, size, -1));
    },
    remove({ id, size }) { setBag(prev => change(prev, id, size, -quantity(id, size))); },
    setDelivery(delivery) {
      if (Object.hasOwn(deliveryOptions, delivery)) setBag(prev => ({ ...prev, delivery }));
    },
  };
}
