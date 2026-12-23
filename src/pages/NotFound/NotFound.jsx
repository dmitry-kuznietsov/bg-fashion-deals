import { useShop } from '../../app/ShopContext.js';
import styles from './NotFound.module.css';

export default function NotFound() {
  const { t } = useShop();
  return <section className={`empty ${styles.missing}`}>
    <h1>{t.missing}</h1>
    <a href="#/" className="button">{t.home}</a>
  </section>;
}
