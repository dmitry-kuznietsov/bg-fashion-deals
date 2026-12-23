import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import BrandLogo from './BrandLogo.jsx';
import styles from './Brands.module.css';

export function BrandTitle() {
  const { t, brands } = useShop();
  return <span className={styles.title}>{t.brands}<span className={styles.count}>{brands.length}</span></span>;
}

export default function Brands() {
  const { t, brands } = useShop();

  return <div className={styles.grid}>
    {brands.map(({ brand, discount }) => (
      <a key={brand} className={styles.tile} href={catalogUrl({ brand })}>
        <div className={styles.art}><BrandLogo brand={brand} /></div>
        <span className={styles.discount}>{t.upTo} −{discount}%</span>
      </a>
    ))}
  </div>;
}
