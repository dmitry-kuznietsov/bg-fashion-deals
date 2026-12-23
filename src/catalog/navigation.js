import { categoryMenu } from './categories.js';
import { selectOffers } from './selectOffers.js';

// Both directions use the same available subcategories and unisex counts.
export function navigationMenus(products) {
  const people = ['women', 'men'].map(gender => ({
    key: gender,
    params: { gender },
    groups: categoryMenu(selectOffers(products, { gender })).map(({ key, categories }) => ({
      key, gender, category: key, categories,
    })),
  }));

  const departments = ['clothing', 'shoes'].map(category => ({
    key: category,
    params: { category },
    groups: people.flatMap(({ key, groups }) => {
      const match = groups.find(group => group.category === category);
      return match ? [{ ...match, key }] : [];
    }),
  }));
  return [...people, ...departments].filter(menu => menu.groups.length);
}
