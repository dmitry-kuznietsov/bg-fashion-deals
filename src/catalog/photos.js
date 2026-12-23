export const isPortrait = store => store === 'Daphne' || store === 'FashionHouse';

// Browser failures are local to a single image. Never rebuild or shrink the
// catalogue, even if an entire shop's CDN is unreachable in the visitor's region.
export function photoSources(product, source = product.image) {
  const covers = [product.brandPhoto, product.image];
  const choices = source === product.image
    ? [...covers, ...(product.gallery || [])]
    : [source, ...covers];
  return [...new Set(choices.filter(Boolean))];
}
