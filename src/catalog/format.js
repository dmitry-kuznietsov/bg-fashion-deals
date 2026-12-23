export const sizeLabel = (size, t) => size === 'one' ? t.one : size;
export const priceLabel = (price, lang) => price.toLocaleString(lang, {
  minimumFractionDigits: Number.isInteger(price) ? 0 : 2, maximumFractionDigits: 2,
}) + ' €';

export function filterLabel(key, value, t) {
  if (key === 'size') return sizeLabel(value, t);
  if (key === 'discount') return value + '%+';
  if (key === 'brand' || key === 'store') return value;
  return t[value];
}
