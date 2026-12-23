// Some SportenSviat entries share a SKU even across different models. Never
// collapse by SKU alone, pool sizes from different URLs or merge different sellers.
export function distinctOffers(items) {
  const seen = new Map();
  const result = [];
  for (const item of items) {
    if (item.store !== 'SportenSviat' || !item.sku) {
      result.push(item);
      continue;
    }
    const slug = new URL(item.url).pathname.replace(/\/\d+-/, '/');
    const key = JSON.stringify([item.store, item.brand, item.sku, item.model, item.gender,
      item.category, slug, item.price, item.oldPrice, [...item.sizes].sort()]);
    const index = seen.get(key);
    if (index === undefined) {
      seen.set(key, result.length);
      result.push(item);
    } else {
      const current = result[index];
      result[index] = { ...current, aliases: [...new Set([...(current.aliases || []), item.id])] };
    }
  }
  return result;
}
