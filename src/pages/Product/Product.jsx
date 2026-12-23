import { useState } from 'react';
import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import OfferGrid from '../../components/offers/OfferGrid.jsx';
import SaveButton from '../../components/offers/SaveButton.jsx';
import Prices from '../../components/offers/Prices.jsx';
import { priceLabel, sizeLabel } from '../../catalog/format.js';
import { sortSizes } from '../../catalog/catalog.js';
import { department, itemCategory } from '../../catalog/categories.js';
import PriceBadges from '../../components/offers/PriceBadges.jsx';
import PriceHistory from './PriceHistory.jsx';
import AddToBag from './AddToBag.jsx';
import Gallery from './Gallery.jsx';
import styles from './Product.module.css';

const swatches = {
  sand: '#eadcc6', black: '#222', denim: '#6682a6', blue: '#53707b', navy: '#2a3851',
  cream: '#ece1d0', silver: '#c4c5c6', white: '#fcfcfc', charcoal: '#444', burgundy: '#722a39',
  olive: '#787951', brown: '#79503b', grey: '#929295', red: '#bf3234', pink: '#efb4c6', green: '#346147',
};

export default function Product({ product: p, size }) {
  const { t, lang, products } = useShop();
  const [selected, setSelected] = useState(p.sizes.includes(size) ? size : p.sizes[0]);
  const category = itemCategory(p.category);
  const section = department(category);
  const options = sortSizes([...p.sizes, ...(p.soldOut || [])]);
  const others = products.filter(other => other.id !== p.id &&
    (p.category === other.category || p.brand === other.brand))
    .sort((a, b) => Number(p.category === b.category) - Number(p.category === a.category));

  return <div className="wrap">
    <nav className={styles.crumbs} aria-label={t.catalog}>
      <a href="#/">{t.home}</a>
      {section && section !== category && <a href={catalogUrl({ category: section })}>{t[section]}</a>}
      <a href={catalogUrl({ category })}>{t[category]}</a>
      <span>{p.brand} {p.model}</span>
    </nav>
    <article className={styles.product}>
      <Gallery product={p} />
      <div className={styles.info}>
        <div className="row"><h1>{p.brand} {p.model}</h1><SaveButton product={p} /></div>
        <p className={styles.subtitle}>{t[category]} · {t[p.gender]}{p.color && <span> · {t[p.color]}</span>}
          {p.sku && <span className={styles.sku}> · {p.sku}</span>}</p>
        <Prices product={p} detail />
        <PriceBadges trend={p.trend} />
        <p className={styles.saving}>{t.saving} {priceLabel(p.oldPrice - p.price, lang)}</p>
        <div className={styles.variants}>
          {p.color && <p className={styles.colour}><b>{t.colour}</b><span style={{ backgroundColor: swatches[p.color] }} />{t[p.color]}</p>}
          <div className="row">
            <b>{t.size}{section === 'shoes' ? ' (EU)' : ''}</b>
            {selected && <span aria-live="polite">{t.chosen} {sizeLabel(selected, t)}</span>}
          </div>
          <div className={styles.sizes} role="group" aria-label={t.size}>
            {options.map(s => (
              <button key={s} onClick={() => setSelected(s)} disabled={!p.sizes.includes(s)}
                aria-pressed={s === selected}>{sizeLabel(s, t)}</button>
            ))}
          </div>
        </div>
        <AddToBag key={selected} product={p} size={selected} />
        <PriceHistory trend={p.trend} />
      </div>
    </article>
    {others.length > 0 && <section className={styles.related}><h2>{t.similar}</h2><OfferGrid items={others.slice(0, 4)} /></section>}
  </div>;
}
