import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import CategoryMenu from './CategoryMenu.jsx';
import styles from './Navigation.module.css';

export default function Navigation() {
  const { t, show, route } = useShop();
  const active = route.page === 'catalog' ? route.params : {};

  return <>
    <CategoryMenu active={active} />
    <div className={styles.group}>
      <button className="nav-action" onClick={() => show('brands')} aria-haspopup="dialog" data-active={!!active.brand}>{t.brands}</button>
      <a className={styles.sale + ' nav-action'} href={catalogUrl({ discount: '50' })} data-active={active.discount === '50'}>{t.sale}</a>
    </div>
  </>;
}
