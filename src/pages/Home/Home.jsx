import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import OfferGrid from '../../components/offers/OfferGrid.jsx';
import { collections } from '../../assets/collections.js';
import everyday from './images/everyday.webp';
import mobile from './images/everyday-mobile.webp';
import shop from './images/sale.webp';
import SavedShowcase from './SavedShowcase.jsx';
import BrandStrip from './BrandStrip.jsx';
import styles from './Home.module.css';

export default function Home() {
  const { t, products, filters } = useShop();
  const today = products.filter(p => p.trend?.today);
  return <>
    <section className={styles.hero}>
      <picture>
        <source media="(max-width: 710px)" srcSet={mobile} />
        <img className={styles.cover} src={everyday} fetchpriority="high" alt="" />
      </picture>
      <div>
        <h1>{t.heroTitle}</h1>
        <p>{t.intro}</p>
      </div>
      <a className="button light" href={catalogUrl()}>{t.explore}</a>
    </section>

    <section className={`wrap ${styles.featured}`}>
      <div className={styles.heading}><h2>{t.fresh}</h2><p>{t.selection}</p></div>
      <OfferGrid items={products.slice(0, 8)} />
      <div className={styles.actions}>
        <a className="button" href={catalogUrl()}>{t.allOffers}</a>
      </div>
    </section>

    {today.length > 0 && <section className={`wrap ${styles.featured}`}>
      <div className={styles.heading}><h2>{t.today}</h2><p>{t.todayIntro}</p></div>
      <OfferGrid items={today.slice(0, 4)} />
      <div className={styles.actions}>
        <a className="button" href={catalogUrl({ reduced: 'today' })}>{t.allOffers} ({today.length})</a>
      </div>
    </section>}

    {filters.brand.length > 0 && <BrandStrip brands={filters.brand} />}
    <section className={`wrap ${styles.campaign}`}>
      <img loading="lazy" width="1254" height="623" alt="" src={shop} />
      <div>
        <h2>{t.dealTitle}</h2>
        <p>{t.dealCopy}</p>
        <strong>−50%</strong>
        <a href={catalogUrl({ discount: '50' })} className="button">{t.viewEdit}</a>
      </div>
    </section>

    <section className={`wrap ${styles.collections}`}>
      <div className={styles.heading}><h2>{t.collections}</h2><p>{t.collectionsHint}</p></div>
      <div className={styles.mosaic}>
        {Object.entries(collections).map(([name, { image, params }]) => (
          <a key={name} className={styles[name]} href={catalogUrl(params)}>
            <img alt="" className={styles.cover} src={image} loading="lazy" />
            <span>{t[name]}</span>
          </a>
        ))}
      </div>
    </section>
    <SavedShowcase />
  </>;
}
