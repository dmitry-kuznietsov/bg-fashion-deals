import { useShop } from '../../app/ShopContext.js';
import styles from './PriceBadges.module.css';

export default function PriceBadges({ trend, compact = false }) {
  const { t } = useShop();
  if (!trend?.dropped && !trend?.best) return null;
  return <div className={styles.badges}>
    {trend.dropped && !(compact && trend.best) && <span>{t.priceDropped}</span>}
    {trend.best && <span className={styles.best} title={t.bestHint}>{t.bestPrice}</span>}
  </div>;
}
