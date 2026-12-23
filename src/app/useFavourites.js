import { useEffect, useState } from 'react';
import { read, write } from './storage.js';

const key = 'dealpoint-demo-favourites-v1';

function savedIds(products) {
  let ids;
  try { ids = JSON.parse(read(key)); } catch { return []; }
  if (!Array.isArray(ids)) return [];
  const available = new Map();
  for (const p of products) {
    available.set(p.id, p.id);
    for (const id of p.aliases || []) available.set(id, p.id);
  }
  return [...new Set(ids.map(id => available.get(id)).filter(Boolean))];
}

export function useFavourites(products) {
  const [favourites, setFavourites] = useState(() => savedIds(products));
  useEffect(() => write(key, JSON.stringify(favourites)), [favourites]);

  function toggle(id) {
    setFavourites(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }

  const visible = new Set(products.filter(p => !p.hidden).map(p => p.id));
  return { favourites: favourites.filter(id => visible.has(id)), toggle };
}
