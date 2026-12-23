const groups = {
  clothing: ['dresses', 'tops', 'tees', 'skirts', 'jeans', 'trousers', 'shorts', 'knitwear',
    'sweatshirts', 'blazers', 'jackets', 'leggings', 'tracksuits', 'swimwear', 'otherClothing'],
  shoes: ['sneakers', 'sandals', 'boots', 'footballBoots'],
  accessories: ['bags', 'wallets', 'sunglasses', 'caps', 'belts', 'socks', 'otherAccessories'],
};

export const departments = Object.keys(groups);

// In shop and demo records "shoes" is the original code for sneakers.
// Keep the public ?category=shoes link for the whole footwear department.
export const itemCategory = category => category === 'shoes' ? 'sneakers' : category;

export function department(category) {
  return departments.find(key => category === key || groups[key].includes(category));
}

export function categoryChoices(categories) {
  const available = new Set(categories.map(itemCategory));
  const parents = departments.filter(key => groups[key].some(item => available.has(item)));
  return [...new Set([...parents, ...available])];
}

export function categoryMenu(products) {
  const counts = new Map();
  for (const product of products) {
    const key = itemCategory(product.category);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return departments.map(key => ({
    key,
    categories: groups[key].filter(name => counts.has(name)).map(name => ({ name, count: counts.get(name) })),
  })).filter(group => group.categories.length);
}
