import { department } from '../src/catalog/categories.js';
import { categoryOf } from './stores/puma.js';

const names = new Map(['The North Face', 'Salomon', 'Hoka', 'Mont', 'Ellesse'].map(name => [name.toLowerCase(), name]));
const division = { shoes: 'Footwear', clothing: 'Apparel', accessories: 'Accessories' };

// Apply the same corrections to live listings and reusable snapshots.
export function normalizeOffer(item) {
  const product = { ...item, brand: names.get(item.brand.toLowerCase()) || item.brand };
  const group = department(product.category);
  if (product.store === 'PUMA') {
    product.category = categoryOf(product.model, division[group]) || product.category;
  }
  if (group === 'shoes') {
    const sizes = product.sizes.map(parseFloat);
    const small = sizes.length && sizes.every(n => n >= 16 && n < 34);
    const youth = /\b(?:GS|JR|PSV|TDV|Junior|Kids)\b/i.test(product.model);
    if (product.store === 'SportenSviat' && product.gender === 'unisex' && (small || youth)) {
      product.gender = 'kids';
    }
    if (product.store === 'Absolute Teamsport' && product.brand === 'Skechers' &&
        / J$/.test(product.model) && sizes.some(n => n < 34)) product.gender = 'kids';
    // Some Buzz options repeat US or UK numbers in the EU field.
    if (product.store === 'Buzz' && sizes.some(n => n < 16)) {
      product.sizes = product.sizes.filter(s => parseFloat(s) >= 16);
      if (!product.sizes.length) return;
    }
  }
  function sizeName(size) {
    if (product.category === 'bags' && /^(?:MISC|NS)$/.test(size)) return 'one';
    return size.replace(/\s*см$/i, ' cm');
  }
  product.sizes = [...new Set(product.sizes.map(sizeName))];
  if (product.soldOut) {
    product.soldOut = [...new Set(product.soldOut.map(sizeName))].filter(s => !product.sizes.includes(s));
  }
  return product;
}
