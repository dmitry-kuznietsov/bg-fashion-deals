import { Heart } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import './SaveButton.css';

export default function SaveButton({ product }) {
  const { t, favourites, toggle } = useShop();
  const saved = favourites.includes(product.id);
  return (
    <button className="save" aria-pressed={saved}
      aria-label={[saved ? t.remove : t.save, product.brand, product.model].join(' ')}
      onClick={() => toggle(product.id)}>
      <Heart fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}
