import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import { catalogUrl } from '../../app/routes.js';
import { orders, selectOffers } from '../../catalog/selectOffers.js';
import OfferGrid from '../offers/OfferGrid.jsx';
import { filterLabel } from '../../catalog/format.js';
import FilterDialog from './FilterDialog.jsx';
import Picker from '../Picker/Picker.jsx';
import styles from './Listing.module.css';

const pageSize = 48;

export default function Listing({ title, params, pool, saved = false }) {
  const { t, checkedAt } = useShop();
  const [opened, setOpened] = useState(false);
  const items = selectOffers(pool, params, t);
  const [visible, setVisible] = useState(() => history.state?.visible || pageSize);
  function showMore() {
    const next = visible + pageSize;
    history.replaceState({ ...history.state, visible: next }, '');
    setVisible(next);
  }
  const active = Object.entries(params).filter(([key]) => key !== 'sort' && key !== 'reduced');
  const emptyToday = params.reduced && !active.length && !items.length;
  const reset = catalogUrl({ reduced: params.reduced }, saved);
  const url = changes => catalogUrl({ ...params, ...changes }, saved);

  return <section className={`wrap ${styles.catalog}`}>
    <div className="row">
      {title}
      <span className={styles.count} aria-live="polite"><span>{t.offers} · </span>{items.length}</span>
    </div>
    {params.reduced && items.length > 0 && <p className={styles.hint}>{t.todayIntro}</p>}
    {!emptyToday && <div className={styles.tools}>
      <button className={styles.filter} onClick={() => setOpened(true)}>
        <SlidersHorizontal />{t.filters}{active.length ? ' (' + active.length + ')' : ''}
      </button>
      <Picker name="sort" align="end" className={styles.sort} label={t.sort} choices={orders} value={params.sort || 'latest'}
        format={order => checkedAt && order === 'latest' ? t.defaultOrder : t[order]}
        onChange={sort => { window.location.hash = url({ sort }); }} />
    </div>}
    {active.length > 0 && <div className={styles.chips}>
      {active.map(([key, value]) => (
        <a key={key} href={url({ [key]: '' })}>
          {key === 'q' ? '“' + value + '”' : filterLabel(key, value, t)}<X />
        </a>
      ))}
      <a className="under" href={reset}>{t.reset}</a>
    </div>}
    {opened && <FilterDialog params={params} pool={pool} saved={saved} close={() => setOpened(false)} />}
    {items.length > 0 ? <OfferGrid items={items.slice(0, visible)} size={params.size} /> :
      emptyToday ? <div className="empty">
        <h2>{t.noDrops}</h2><p>{t.todayHint}</p>
        <a href={catalogUrl()} className="button">{t.allOffers}</a>
      </div> : <div className="empty"><h2>{t.empty}</h2><p>{t.tryAgain}</p>
        <a href={reset} className="button">{t.reset}</a>
      </div>}
    {visible < items.length && <div className={styles.more}>
      <button className="button" onClick={showMore}>{t.loadMore}</button>
      <span aria-live="polite">{visible} / {items.length}</span>
    </div>}
  </section>;
}
