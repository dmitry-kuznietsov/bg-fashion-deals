import women from './collections/women.webp';
import men from './collections/men.webp';
import shoes from './collections/shoes.webp';
import accessories from './collections/accessories.webp';
import clothing from './collections/clothing.webp';
import sale from './collections/sale.webp';

export const collections = {
  shoes: { image: shoes, params: { category: 'shoes' } },
  women: { image: women, params: { gender: 'women' } },
  men: { image: men, params: { gender: 'men' } },
  accessories: { image: accessories, params: { category: 'accessories' } },
  sale: { image: sale, params: { discount: '50' } },
  clothing: { image: clothing, params: { category: 'clothing' } },
};
