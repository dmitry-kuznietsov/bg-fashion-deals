import { useEffect, useMemo, useState } from 'react';
import { priceTrend } from '../catalog/prices.js';

export function usePriceHistory(catalog) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => {
      const current = Date.now();
      setNow(value => current - value >= 60000 ? current : value);
    };
    const timer = setInterval(tick, 60000);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', tick);
    };
  }, []);
  return useMemo(() => {
    const products = catalog.products.map(p => {
      const time = Date.parse(p.checkedAt || catalog.checks?.[p.store] || catalog.checkedAt);
      const points = p.history || (Number.isFinite(time) ? [[time, Math.round(p.price * 100)]] : []);
      return { ...p, trend: priceTrend(points, p.price, now) };
    });
    return { ...catalog, products };
  }, [catalog, now]);
}
