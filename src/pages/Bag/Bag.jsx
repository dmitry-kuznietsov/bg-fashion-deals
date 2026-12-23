import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import { productUrl } from '../../app/routes.js';
import { priceLabel, sizeLabel } from '../../catalog/format.js';
import { promoCode } from './bag.js';
import { copy } from './copy.js';
import styles from './Bag.module.css';

export function EmptyBag() {
  const { lang } = useShop();
  const c = copy[lang];
  return <section className={`empty wrap ${styles.empty}`}>
    <ShoppingBag aria-hidden="true" />
    <h1>{c.empty}</h1>
    <p>{c.emptyHint}</p>
    <a className="button" href="#/catalog">{c.keep}</a>
  </section>;
}

function Promo() {
  const { bag, lang } = useShop();
  const c = copy[lang];
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);

  function apply(code) {
    const ok = bag.applyPromo(code);
    if (ok) setValue('');
    setInvalid(!ok);
  }

  return bag.promo ?
    <div className={styles.applied}>
      <span>{c.promo} <b>{bag.promo}</b></span>
      <button type="button" aria-label={c.clear} onClick={bag.removePromo}><X /></button>
    </div> :
    <form className={styles.promo} onSubmit={e => { e.preventDefault(); apply(value); }}>
      <div>
        <input aria-label={c.promo} placeholder={c.promo} value={value}
          onChange={e => { setValue(e.target.value); setInvalid(false); }}
          maxLength={32} autoComplete="off" spellCheck={false} aria-invalid={invalid} />
        <button type="submit">{c.apply}</button>
      </div>
      {invalid && <p role="alert">{c.invalid}</p>}
      <p>{c.offer} <button type="button" className="under" onClick={() => apply(promoCode)}>{promoCode}</button></p>
    </form>;
}

function Item({ item, compact }) {
  const { t, lang, bag } = useShop();
  const c = copy[lang];
  const { product, id, size, quantity, cents } = item;
  const name = product.brand + ' ' + product.model;
  const url = productUrl(id, size);
  const label = sizeLabel(size, t);
  return <li className={styles.item}>
    <a href={url} className={styles.photo} tabIndex={-1} aria-hidden="true"><img src={product.image} alt="" /></a>
    <div className={styles.meta}>
      <a href={url} className={styles.name}>{name}</a>
      <div className={styles.variant}>
        {size === 'one' ? label : t.size + ' ' + label}
        {compact ? ' × ' + quantity : product.color && t[product.color] && ' · ' + t[product.color]}
      </div>
    </div>
    <div className={styles.price}>
      <strong>{priceLabel(cents / 100, lang)}</strong>
      {!compact && product.oldPrice > product.price && <del>{priceLabel(product.oldPrice * quantity, lang)}</del>}
    </div>
    {!compact && <div className={styles.controls}>
      <div className={styles.stepper} role="group" aria-label={name + ' · ' + label}>
        <button type="button" aria-label={c.less} disabled={quantity <= 1} onClick={() => bag.decrement(item)}><Minus /></button>
        <span aria-live="polite">{quantity}</span>
        <button type="button" aria-label={c.more} disabled={quantity >= bag.limit} onClick={() => bag.add(product, size)}><Plus /></button>
      </div>
      <button type="button" className={styles.remove} aria-label={c.remove + ' ' + name + ' · ' + label} onClick={() => bag.remove(item)}><Trash2 /></button>
    </div>}
  </li>;
}

function Items({ compact = false }) {
  const { bag } = useShop();
  return <ul className={compact ? styles.preview : styles.items}>
    {bag.items.map(item => <Item key={JSON.stringify([item.id, item.size])} item={item} compact={compact} />)}
  </ul>;
}

export function Summary({ checkingOut = false, onSubmit }) {
  const { lang, bag } = useShop();
  const c = copy[lang];
  return <aside className={styles.summary}>
    <div className="row">
      <h2>{c.summary}</h2>
      {checkingOut && <a className="under" href="#/bag">{c.edit}</a>}
    </div>
    {checkingOut && <Items compact />}
    <Promo />
    <div className={styles.totals} aria-live="polite" aria-atomic="true">
      <div><span>{c.subtotal} ({bag.count})</span><span>{priceLabel(bag.subtotal, lang)}</span></div>
      {bag.promo && <div className={styles.discount}><span>{c.promo} −10%</span><span>−{priceLabel(bag.discount, lang)}</span></div>}
      <div><span>{c[bag.delivery]}</span><span>{bag.shipping ? priceLabel(bag.shipping, lang) : c.free}</span></div>
      <div className={styles.total}><span>{c.total}</span><span>{priceLabel(bag.total, lang)}</span></div>
    </div>
    {checkingOut
      ? <button className="button" type="button" onClick={onSubmit}>{c.place}</button>
      : <a className="button" href="#/checkout">{c.checkout}</a>}
    <p className={styles.disclaimer}>{c.notice}</p>
  </aside>;
}

export default function Bag() {
  const { bag, lang } = useShop();
  const c = copy[lang];
  if (!bag.count) return <EmptyBag />;
  return <div className={`wrap ${styles.page}`}>
    <div className={styles.layout}>
      <section>
        <h1>{c.bag} <span>{bag.count}</span></h1>
        <Items />
        <a className="under" href="#/catalog">{c.keep}</a>
      </section>
      <Summary />
    </div>
  </div>;
}
