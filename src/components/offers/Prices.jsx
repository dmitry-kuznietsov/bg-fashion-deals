import { useShop } from '../../app/ShopContext.js';
import { priceLabel } from '../../catalog/format.js';
import './Prices.css';

export default function Prices({ product, detail = false }) {
  const { lang } = useShop();
  return <div className="prices">
    <strong>{priceLabel(product.price, lang)}</strong>
    <del className="reference">{priceLabel(product.oldPrice, lang)}</del>
    {detail && <span className="discount">−{product.discount}%</span>}
  </div>;
}
