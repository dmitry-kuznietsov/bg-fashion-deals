import { Heart, ChevronRight } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import styles from './SavedLink.module.css';

export default function SavedLink({ header = false, menu = false }) {
  const { t, favourites } = useShop();
  const count = favourites.length;
  const label = count ? t.saved + ' (' + count + ')' : t.saved;

  return <a className={header ? 'saved nav-action' : styles.link} href="#/saved" aria-label={label} title={label}>
    {menu && <Heart aria-hidden="true" />}
    {header && <span className={styles.counter}>
      <Heart aria-hidden="true" />
      {count > 0 && <span className={styles.badge} key={count}>{count > 99 ? '99+' : count}</span>}
    </span>}
    <span className={header ? styles.title : undefined}>{t.saved}</span>
    {!header && count > 0 && <span className={styles.badge}>{count}</span>}
    {menu && <ChevronRight aria-hidden="true" />}
  </a>;
}
