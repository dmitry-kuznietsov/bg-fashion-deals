import { useShop } from '../../app/ShopContext.js';
import { catalogUrl } from '../../app/routes.js';
import Listing from '../../components/Listing/Listing.jsx';
import styles from './Saved.module.css';

export default function Saved({ params }) {
  const { t, favourites, products } = useShop();
  const items = products.filter(p => favourites.includes(p.id));

  if (!items.length) {
    return <section className={`empty wrap ${styles.saved}`}>
      <h1>{t.emptySaved}</h1>
      <p>{t.saveHint}</p>
      <a className="button" href={catalogUrl()}>{t.explore}</a>
    </section>;
  }
  return <Listing saved params={params} pool={items} title={<h1 className={styles.title}>{t.saved}</h1>} />;
}
