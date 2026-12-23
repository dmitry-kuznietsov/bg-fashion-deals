import { productUrl } from '../../app/routes.js';
import ProductPhoto from './ProductPhoto.jsx';
import SaveButton from './SaveButton.jsx';
import PriceBadges from './PriceBadges.jsx';
import Prices from './Prices.jsx';
import './OfferGrid.css';

export default function OfferGrid({ items, size }) {
  return <div className="grid">
    {items.map(p => (
      <article className="card" data-dark-corner={p.darkCorner} key={p.id}>
        <a href={productUrl(p.id, size)}>
          <div className="tile">
            <ProductPhoto product={p} loading="lazy" width="443" height="443" />
            <span className="discount">−{p.discount}%</span>
          </div>
          <h3>{p.brand} {p.model}</h3>
          <Prices product={p} />
          <PriceBadges trend={p.trend} compact />
        </a>
        <SaveButton product={p} />
      </article>
    ))}
  </div>;
}
