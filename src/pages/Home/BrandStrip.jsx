import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import BrandLogo from '../../components/brands/BrandLogo.jsx';
import styles from './Home.module.css';

function revealKeyboardLink(event) {
  const link = event.currentTarget;
  if (link.matches(':focus-visible')) {
    link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

export default function BrandStrip({ brands }) {
  const { t } = useShop();
  const [paused, setPaused] = useState(false);
  return <section className={`wrap ${styles.strip} ${paused ? styles.paused : ''}`} aria-label={t.brands}>
    <div className={styles.stripTrack}>
      {[false, true].map(clone => (
        <div key={String(clone)} className={styles.stripSet} aria-hidden={clone}>
          {brands.map(brand => (
            <a key={brand} href={catalogUrl({ brand })} tabIndex={clone ? -1 : 0}
              aria-label={brand} onFocus={revealKeyboardLink}>
              <BrandLogo brand={brand} />
            </a>
          ))}
        </div>
      ))}
    </div>
    <button onClick={() => setPaused(!paused)} aria-label={paused ? t.play : t.pause}>
      {paused ? <Play /> : <Pause />}
    </button>
  </section>;
}
