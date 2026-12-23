import { useState } from 'react';
import { useShop } from '../../app/ShopContext.js';
import { priceLabel } from '../../catalog/format.js';
import { shopDate, shopZone } from '../../catalog/prices.js';
import styles from './PriceHistory.module.css';

function Timeline({ points }) {
  const { t, lang } = useShop();
  const [picked, setPicked] = useState(null);
  const last = points.length - 1;
  const index = Math.min(picked ?? last, last);
  const [start] = points[0];
  const [end] = points[last];
  const sameDay = shopDate(start) === shopDate(end);
  const format = (time, full = false) => new Date(time).toLocaleString(lang, {
    timeZone: shopZone, ...(full || !sameDay ? { day: 'numeric', month: 'short' } : {}),
    ...(full || sameDay ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
  });
  const amounts = points.map(([, price]) => price);
  const high = Math.max(...amounts);
  const low = Math.min(...amounts);
  const coords = points.map(([time, price]) => ({
    x: start === end ? 50 : 100 * (time - start) / (end - start),
    y: high === low ? 50 : 12 + 76 * (high - price) / (high - low),
  }));
  const path = coords.map(({ x, y }, i) => (i ? 'H' : 'M') + x + (i ? 'V' : ' ') + y).join(' ');
  const [time, cents] = points[index];
  const price = priceLabel(cents / 100, lang);

  function pick(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left - 7) / (rect.width - 14) * 100;
    let nearest = 0;
    coords.forEach((point, i) => {
      if (Math.abs(point.x - x) < Math.abs(coords[nearest].x - x)) nearest = i;
    });
    setPicked(nearest);
  }

  function onKey(event) {
    const target = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1,
      ArrowUp: index + 1, Home: 0, End: last }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setPicked(Math.max(0, Math.min(target, last)));
  }

  const controls = last ? {
    role: 'slider', tabIndex: 0, 'aria-label': t.priceHistory, 'aria-valuemin': 1,
    'aria-valuemax': points.length, 'aria-valuenow': index + 1, 'aria-valuetext': format(time, true) + ', ' + price,
    onPointerMove: pick, onPointerDown: pick, onKeyDown: onKey,
    onPointerLeave: e => { if (e.pointerType === 'mouse') setPicked(null); },
    onBlur: () => setPicked(null),
  } : {};

  return <>
    <div className={styles.readout}>
      <time dateTime={new Date(time).toISOString()}>{format(time, true)}</time>
      <strong>{price}</strong>
    </div>
    {last > 0 ? <>
      <div className={styles.plot} {...controls}>
        <div className={styles.inset}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 12H100 M0 50H100 M0 88H100" className={styles.grid} />
            <path d={path} className={styles.line} />
            <path d={'M' + coords[index].x + ' 0V100'} className={styles.guide} />
          </svg>
          <span className={styles.dot} style={{ left: coords[index].x + '%', top: coords[index].y + '%' }} />
        </div>
      </div>
      <div className={styles.labels}><span>{format(start)}</span><span>{format(end)}</span></div>
    </> : <p className={styles.first}>{t.firstCheck}</p>}
  </>;
}

export default function PriceHistory({ trend }) {
  const { t, lang } = useShop();
  if (!trend) return null;
  return <section className={styles.history} aria-label={t.priceHistory}>
    <h2>{t.priceHistory}</h2>
    <div className={styles.summary}>
      <span>{t.lowest30}</span>
      <strong>{priceLabel(trend.min, lang)}</strong>
    </div>
    <Timeline points={trend.points} />
    <p className={styles.note}>{t.historyHint}</p>
  </section>;
}
