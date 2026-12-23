import { useRef, useState } from 'react';
import { useShop } from '../../app/ShopContext.js';
import ProductPhoto from '../../components/offers/ProductPhoto.jsx';
import styles from './Product.module.css';

export default function Gallery({ product }) {
  const { t } = useShop();
  const [active, setActive] = useState(0);
  const view = useRef(null);
  const pictures = product.gallery?.length ? product.gallery : [product.image];
  const choose = index => {
    const element = view.current;
    element.scrollTo({ left: index * element.clientWidth });
  };
  return <section className={styles.gallery} aria-label={t.photo}>
    <div ref={view} className={styles.slides}
      onScroll={e => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
      {pictures.map((src, i) => <ProductPhoto key={src} product={product} source={src}
        alt={product.brand + ' ' + product.model + ' · ' + t.photo + ' ' + (i + 1)} />)}
    </div>
    {pictures.length > 1 && <div className={styles.thumbs}>
      {pictures.map((src, i) => <button key={src} aria-label={t.photo + ' ' + (i + 1)}
        onClick={() => choose(i)} aria-pressed={i === Math.min(active, pictures.length - 1)}>
        <ProductPhoto product={product} source={src} />
      </button>)}
    </div>}
  </section>;
}
