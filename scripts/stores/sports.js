const clothing = [
  [/къси панталон|шорти/i, 'shorts'], [/екип(?!ировка)|комплект|анцуг(?!.*долнище)/i, 'tracksuits'],
  [/долнище|долно|панталон|анцуг/i, 'trousers'], [/клин/i, 'leggings'],
  [/тениск|фланелк|поло шърт/i, 'tees'], [/суи[тй]|суй|горнище|горно|суич|суит/i, 'sweatshirts'],
  [/яке|жилетка|елек|ветровка/i, 'jackets'], [/блуз|бюстие|потник|риза|топ(?=\s|$)/i, 'tops'],
  [/бански/i, 'swimwear'], [/рокля/i, 'dresses'], [/пола/i, 'skirts'],
  [/портмоне|портфейл/i, 'wallets'], [/раница|чант|сак |backpack/i, 'bags'], [/шапка/i, 'caps'],
  [/чорап/i, 'socks'], [/футболни (?:обувки|маратонки)|бутонки|стоножки|обувки за футбол|\b(?:fg\/mg|fg|ag)\b/i, 'footballBoots'],
  [/сандал|джапанк|чехл/i, 'sandals'], [/боти|ботуш/i, 'boots'],
  [/марато?нк|мараонк|кец|обувк|гуменк|all star/i, 'shoes'],
];

export function sportBrand(value) {
  return ['Nike', 'adidas', 'Puma', 'Jordan', 'Converse', 'Reebok', 'Asics', 'Under Armour',
    'New Balance', 'Fila', 'Kappa', 'Champion', 'Umbro', 'Lotto', 'Vans', 'Skechers'].find(brand =>
    new RegExp('\\b' + brand + '\\b', 'i').test(value));
}

export function sportsDescription(name, manufacturer, trail = '') {
  const brand = sportBrand(manufacturer) || sportBrand(name);
  if (!brand) return;
  const category = clothing.find(([pattern]) => pattern.test(name))?.[1] || clothing.find(([pattern]) => pattern.test(trail))?.[1];
  if (!category) return;
  const gender = /юнош|детск|бебеш|момич|момче|\b(?:kids|infant|psv)\b/i.test(name + trail) ? 'kids' :
    /мъжк|мъже/i.test(name + trail) ? 'men' : /дамск|дамси|жени|\bwmns\b/i.test(name + trail) ? 'women' : 'unisex';
  const model = name.slice(name.search(/[a-z0-9]/i) < 0 ? 0 : name.search(/[a-z0-9]/i))
    .replace(new RegExp('^(?:Air )?' + brand + '\\s+', 'i'), '').replace(/^[MWU]\s+/, '')
    .replace(/^(?:NK|N K)\s+/, '').replace(/\s+/g, ' ').trim()
    .replace(/\b[A-Z]{3,}\b/g, word => ['NSW', 'HBR', 'HDY', 'JDI'].includes(word) ? word : word[0] + word.slice(1).toLowerCase());
  if (model) return { brand, model, gender, category };
}

export function sportListing(card, url, image) {
  const id = card.querySelector('.add_to_compare')?.getAttribute('data-id-product');
  if (!/^\d+$/.test(id) || !new URL(url).pathname.includes('/' + id + '-')) return;
  const availability = card.querySelector('.availability')?.text.trim();
  if (!/^(Available|Продуктът е наличен в различни варианти)$/i.test(availability)) return;
  const name = card.querySelector('a.product-name')?.text.trim() || '';
  const info = sportsDescription(name);
  if (!info) return;
  const second = card.querySelector('img[data-rollover]')?.getAttribute('data-rollover');
  return {
    ...info, id: 'ss-' + id, sku: card.querySelector('.product-reference')?.text.trim(),
    gallery: [...new Set([image, second].filter(Boolean))], sizes: [], stock: 'listing',
  };
}
