import { ChevronRight, ShoppingBag } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import styles from './SavedLink.module.css';

export default function BagLink({ menu = false }) {
  const { t, bag: { count } } = useShop();
  const label = count ? t.bag + ' (' + count + ')' : t.bag;
  return <a className={menu ? undefined : 'bag nav-action'} href="#/bag" aria-live="polite" aria-atomic="true" aria-label={label} title={label}>
    {menu ? <>
      <ShoppingBag aria-hidden="true" />
      {t.bag}
      {count > 0 && <span className={styles.badge}>{count}</span>}
      <ChevronRight aria-hidden="true" />
    </> : <span className={styles.counter}>
      <ShoppingBag aria-hidden="true" />
      <span className={styles.badge} aria-hidden="true">
        {count > 0 && (count > 99 ? '99+' : count)}
      </span>
    </span>}
  </a>;
}
