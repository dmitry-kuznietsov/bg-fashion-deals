import { useShop } from '../../app/ShopContext.js';
import Listing from '../../components/Listing/Listing.jsx';
import styles from './Catalog.module.css';

export default function Catalog({ params }) {
  const { t, products } = useShop();
  const title = params.reduced ? t.today : params.q ? t.results : t[params.category] || params.brand || t[params.gender] || t.allOffers;
  return <Listing params={params} pool={products} title={<h1 className={styles.title}>{title}</h1>} />;
}
