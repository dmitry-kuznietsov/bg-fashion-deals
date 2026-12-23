import { department, itemCategory } from './categories.js';

export const orders = ['latest', 'lowest', 'highest', 'biggest'];

function simplify(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
}

export function matchesQuery(p, query, t) {
  if (!query) return true;
  const text = simplify([p.brand, p.model, p.sku, t[p.color], p.store,
    t[itemCategory(p.category)], t[department(p.category)]].join(' '));
  return query.trim().split(/\s+/).every(word => text.includes(simplify(word)));
}

export function selectOffers(pool, params, t) {
  const { q, gender, brand, category, size, discount, store, sort } = params;
  const result = pool.filter(p =>
    (params.reduced !== 'today' || p.trend?.today) &&
    (!gender || p.gender === gender || (p.gender === 'unisex' && gender !== 'kids')) &&
    (!brand || p.brand === brand) &&
    (!category || itemCategory(p.category) === category || department(p.category) === category) &&
    (!store || p.store === store) &&
    (!size || p.sizes.includes(size)) &&
    (!discount || p.discount >= Number(discount)) &&
    matchesQuery(p, q, t)
  );
  if (sort === 'lowest') result.sort((a, b) => a.price - b.price);
  if (sort === 'highest') result.sort((a, b) => b.price - a.price);
  if (sort === 'biggest') result.sort((a, b) => b.discount - a.discount);
  return result;
}
