import { orders } from '../catalog/selectOffers.js';

// Hash links work on GitHub Pages even on a direct load or refresh.
export function productUrl(id, size) {
  return '#/product/' + id + (size ? '?size=' + encodeURIComponent(size) : '');
}

export function catalogUrl(params = {}, saved = false) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  return (saved ? '#/saved' : '#/catalog') + (query.size ? '?' + query : '');
}

export function parseRoute(hash, { products, filters }) {
  const [path, query] = hash.slice(1).split('?');
  if (['/bag', '/checkout', '/account', '/admin'].includes(path)) return { page: path.slice(1) };
  const search = new URLSearchParams(query);
  const params = {};
  for (const [key, choices] of Object.entries({ ...filters, sort: orders })) {
    const value = search.get(key);
    if (choices.includes(value)) params[key] = value;
    else if (key === 'brand' && value) {
      const match = choices.find(name => name.toLowerCase() === value.toLowerCase());
      if (match) params.brand = match;
    }
  }
  const q = search.get('q')?.trim().slice(0, 100);
  if (q) params.q = q;
  if (path === '/catalog' && search.get('reduced') === 'today') params.reduced = 'today';
  if (path === '/catalog') return { page: 'catalog', params };
  if (path === '/saved') return { page: 'saved', params };
  if (path?.startsWith('/product/')) {
    const id = path.slice('/product/'.length);
    const product = products.find(p => p.id === id || p.aliases?.includes(id));
    if (product) return { page: 'product', product, size: params.size };
  }
  return { page: !path || path === '/' ? 'home' : 'missing' };
}
