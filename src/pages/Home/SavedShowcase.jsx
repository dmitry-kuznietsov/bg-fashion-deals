import { Heart } from 'lucide-react';
import { catalogUrl, productUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import Prices from '../../components/offers/Prices.jsx';
import ProductPhoto from '../../components/offers/ProductPhoto.jsx';
import SaveButton from '../../components/offers/SaveButton.jsx';
import styles from './SavedShowcase.module.css';

function SavedItem({ product }) {
  return <article className={styles.item}>
    <a href={productUrl(product.id)}>
      <div className={styles.photo} data-category={product.category}>
        <ProductPhoto product={product} width="320" height="320" loading="lazy" />
        <span className={styles.discount}>−{product.discount}%</span>
      </div>
      <div className={styles.details}>
        <h3>{product.brand} <span>{product.model}</span></h3>
        <Prices product={product} />
      </div>
    </a>
    <SaveButton product={product} />
  </article>;
}

export default function SavedShowcase() {
  const { t, favourites, products } = useShop();
  const recent = favourites.slice(-3).reverse().map(id => products.find(p => p.id === id)).filter(Boolean);
  return <section className={styles.showcase} aria-labelledby="saved-heading">
    <div className={`wrap ${styles.inner}`} data-count={recent.length}>
      <div className={styles.intro}>
        {!recent.length && <Heart aria-hidden="true" />}
        <h2 id="saved-heading">{t.favourites}</h2>
        {recent.length ? (
          <a className="button light" href="#/saved">{t.openSaved} ({favourites.length})</a>
        ) : <>
          <p>{t.saveHint}</p>
          <a className="button light" href={catalogUrl()}>{t.explore}</a>
        </>}
      </div>
      {recent.length > 0 && <div className={styles.items}>
        {recent.map(product => <SavedItem key={product.id} product={product} />)}
      </div>}
    </div>
  </section>;
}
