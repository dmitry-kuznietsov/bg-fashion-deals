import { brands, collection } from './collection.js';
import { day } from '../catalog/prices.js';
import { department } from '../catalog/categories.js';

function variants(category, gender, number) {
  let sizes;
  if (department(category) === 'shoes') {
    const first = gender === 'men' ? 39 : 36;
    const last = gender === 'women' ? 41 : 45;
    sizes = Array.from({ length: last - first + 1 }, (_, i) => String(first + i));
  } else if (category === 'belts') {
    sizes = ['75', '80', '85', '90', '95', '100', '105'];
  } else if (department(category) === 'accessories') {
    return { sizes: ['one'], soldOut: [] };
  } else if (category === 'jeans') {
    sizes = gender === 'women' ? ['W25', 'W26', 'W27', 'W28', 'W29', 'W30', 'W32'] :
      ['W28', 'W29', 'W30', 'W31', 'W32', 'W33', 'W34', 'W36'];
  } else {
    sizes = gender === 'men' ? ['S', 'M', 'L', 'XL', 'XXL'] : ['XS', 'S', 'M', 'L', 'XL'];
  }
  const soldOut = number % 4 === 0 ? [] : [sizes[(number * 3) % sizes.length]];
  return { sizes: sizes.filter(s => !soldOut.includes(s)), soldOut };
}

// Synthetic price points relative to the day the demo opens. Amounts in cents.
function history(number, price, oldPrice, now) {
  const shape = [
    [95, 55, 22, -9, 10, 0, 0],
    [90, 60, 75, 35, -8, 0, 0],
    [82, 82, 50, 42, 0, 0, 0],
    [85, 70, 44, 58, 18, 18, 0],
    [70, 33, 40, -6, -6, 0, 0],
  ][number % 5];
  return [29, 23, 18, 11, 6, 2, 0].map((days, i) => [
    now - days * day, Math.round(price * 100 + (oldPrice - price) * shape[i]),
  ]);
}

// Slot numbers correspond to the individual studio photos, independent of display order.
const featured = [1, 10, 22, 75, 55, 20, 64, 40, 15, 3, 50, 79, 16, 5, 28, 93];

export function studioProducts(imageFor, now = Date.now()) {
  const products = collection.map(([brand, model, category, gender, color, oldPrice, price], index) => {
    const n = index + 1;
    const code = String(n).padStart(3, '0');
    const image = imageFor(code);
    if (!image) throw new Error('Missing product image ' + code);
    return {
      id: 'dp-' + code, sku: 'DP-' + code, store: 'DealPoint', brand: brands[brand],
      model, category, gender, color, oldPrice, price, discount: Math.round(100 * (1 - price / oldPrice)),
      image, gallery: [image], ...variants(category, gender, n), history: history(n, price, oldPrice, now),
    };
  });

  // Alternate categories further down the catalogue, keeping the sequence stable across reloads.
  const result = featured.map(n => products[n - 1]);
  const selected = new Set(featured);
  for (let slot = 0; slot < 9; slot++) {
    for (let i = slot; i < products.length; i += 9) {
      if (!selected.has(i + 1)) result.push(products[i]);
    }
  }
  return result;
}
