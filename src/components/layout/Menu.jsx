import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BadgePercent, ChevronRight, Tags, ChartNoAxesCombined, UserRound } from 'lucide-react';
import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import { collections } from '../../assets/collections.js';
import { departments } from '../../catalog/categories.js';
import { navigationMenus } from '../../catalog/navigation.js';
import Language from './Language.jsx';
import Brands, { BrandTitle } from '../brands/Brands.jsx';
import Dialog from '../Dialog/Dialog.jsx';
import BagLink from './BagLink.jsx';
import SavedLink from './SavedLink.jsx';
import Search from './Search.jsx';
import styles from './Menu.module.css';

function MenuIndex({ menus, open, search }) {
  const { t, filters } = useShop();
  const people = menus.filter(menu => menu.params.gender);
  const sections = departments.filter(key => filters.category.includes(key));

  return <nav className={styles.index} aria-label={t.menu}>
    {people.length > 0 && <section>
      <h3>{t.gender}</h3>
      <div className={styles.people}>
        {people.map(({ key }) => (
          <button key={key} data-section={key} onClick={() => open(key)}>
            <img src={collections[key].image} alt="" />
            <span>{t[key]}</span>
          </button>
        ))}
      </div>
    </section>}
    <section>
      <div className={styles.label}>
        <h3>{t.categories}</h3>
        <a href={catalogUrl()}>{t.fullCatalog}</a>
      </div>
      {sections.map(key => {
        const label = <>
          <img src={collections[key].image} alt="" />
          {t[key]}<ChevronRight aria-hidden="true" />
        </>;
        return menus.some(menu => menu.key === key)
          ? <button key={key} data-section={key} className={styles.category} onClick={() => open(key)}>{label}</button>
          : <a key={key} className={styles.category} href={catalogUrl({ category: key })}>{label}</a>;
      })}
    </section>
    <div className={styles.shortcuts}>
      <button data-section="brands" onClick={() => open('brands')}>
        <Tags aria-hidden="true" /><BrandTitle /><ChevronRight aria-hidden="true" />
      </button>
      <a className={styles.sale} href={catalogUrl({ discount: '50' })}>
        <BadgePercent aria-hidden="true" />{t.half}<ChevronRight aria-hidden="true" />
      </a>
      <a href={catalogUrl({ reduced: 'today' })}>
        <ChartNoAxesCombined aria-hidden="true" />{t.today}<ChevronRight aria-hidden="true" />
      </a>
      {!search && <>
        <SavedLink menu />
        <BagLink menu />
        <a href="#/account"><UserRound aria-hidden="true" />{t.account}<ChevronRight aria-hidden="true" /></a>
      </>}
    </div>
  </nav>;
}

function MenuSection({ menu }) {
  const { t } = useShop();
  return <nav className={styles.details} aria-label={t[menu.key]}>
    <a className="button" href={catalogUrl(menu.params)}>{t.allOffers}</a>
    {menu.groups.map(({ key, gender, category, categories }) => (
      <section key={key} data-group={key}>
        <h3><a href={catalogUrl({ gender, category })}>
          {t[key]}<span>{t.all}</span>
        </a></h3>
        {categories.map(({ name, count }) => (
          <a className={styles.item} key={name} href={catalogUrl({ gender, category: name })}>
            {t[name]}<span>{count}</span>
          </a>
        ))}
      </section>
    ))}
  </nav>;
}

export default function Menu({ close, search }) {
  const { t, products } = useShop();
  const menus = useMemo(() => navigationMenus(products), [products]);
  const [selected, setSection] = useState(null);
  const menu = menus.find(menu => menu.key === selected);
  const section = selected === 'brands' ? selected : menu?.key;
  const viewport = useRef(null);
  const previous = useRef(null);

  function open(key) {
    previous.current = { key, scrollTop: viewport.current.scrollTop };
    setSection(key);
  }

  useLayoutEffect(() => {
    if (section || !previous.current) return;
    const { key, scrollTop } = previous.current;
    viewport.current.scrollTop = scrollTop;
    viewport.current.querySelector('[data-section="' + key + '"]')?.focus({ preventScroll: true });
  }, [section]);

  const index = <MenuIndex menus={menus} open={open} search={search} />;
  const title = section === 'brands' ? <BrandTitle /> : t[section || (search ? 'search' : 'menu')];
  let content = index;
  if (section === 'brands') content = <Brands />;
  else if (menu) content = <MenuSection menu={menu} />;
  else if (search) content = <Search>{index}</Search>;

  return <Dialog title={title} close={close} back={section ? () => setSection(null) : undefined}
    actions={!section && !search && <Language drawer />}
    className={search ? 'browse-dialog search-dialog' : 'browse-dialog menu-drawer'}>
    <div ref={viewport} key={section || 'index'} className={styles.viewport}>
      {content}
    </div>
  </Dialog>;
}
