import { categoryChoices } from './categories.js';

export function sortSizes(values) {
  function rank(size) {
    const letter = ['XXS', 'XS', 'XS/S', 'S', 'S/M', 'M', 'M/L', 'L', 'L/XL', 'XL', 'XL/XXL', 'XXL', '3XL', '4XL', '5XL', '6XL'].indexOf(size);
    if (letter >= 0) return letter;
    if (size === 'one') return Infinity;
    const number = parseFloat(size);
    if (!Number.isFinite(number)) {
      const group = size.match(/^(XXL|XL|XS|L|M|S)/)?.[0];
      return group ? rank(group) + 0.5 : 50;
    }
    return 100 + number + (size.endsWith('⅓') ? 1/3 : size.endsWith('⅔') ? 2/3 : 0);
  }
  return [...new Set(values)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'en', { numeric: true }));
}

// Keep the original order within each shop while alternating sellers.
function interleave(items, sellers) {
  const groups = sellers.map(store => items.filter(p => p.store === store));
  const result = [];
  for (let i = 0; i < Math.max(...groups.map(group => group.length)); i++) {
    for (const group of groups) if (group[i]) result.push(group[i]);
  }
  return result;
}

// Use the full published catalogue for the directory, even if an individual
// device temporarily fails to download some of the product photos.
export function brandDirectory({ products, filters }) {
  const discounts = new Map();
  for (const { brand, discount } of products) {
    discounts.set(brand, Math.max(discounts.get(brand) || 0, discount));
  }
  return filters.brand.map(brand => ({ brand, discount: discounts.get(brand) }));
}

export function catalogData(items, checkedAt, checks = {}) {
  const brands = [...new Set(items.map(p => p.brand))].sort((a, b) => a.localeCompare(b));
  const stores = [...new Set(items.map(p => p.store))];
  const filters = {
    gender: ['women', 'men', 'kids'].filter(gender =>
      items.some(p => p.gender === gender || (gender !== 'kids' && p.gender === 'unisex'))),
    category: categoryChoices(items.map(p => p.category)),
    brand: brands,
    size: sortSizes(items.flatMap(p => p.sizes)),
    discount: ['20', '30', '40', '50', '60'].filter(min => items.some(p => p.discount >= Number(min))),
    store: stores,
  };
  return { products: interleave(items, stores), filters, checkedAt, checks };
}
