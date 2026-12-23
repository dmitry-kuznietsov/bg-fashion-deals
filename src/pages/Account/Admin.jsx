import { useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, RotateCcw, Search } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import { productUrl } from '../../app/routes.js';
import { priceLabel, sizeLabel } from '../../catalog/format.js';
import { matchesQuery } from '../../catalog/selectOffers.js';
import Dialog from '../../components/Dialog/Dialog.jsx';
import { copy } from './copy.js';
import { sizeRange } from './inventory.js';
import account from './Account.module.css';
import styles from './Admin.module.css';

function EditProduct({ product, close, save, reset }) {
  const { t, lang, inventory, bag } = useShop();
  const c = copy[lang];
  const [sizes, setSizes] = useState(product.sizes);
  const [error, setError] = useState('');
  const removed = bag.items.some(line => line.id === product.id && !sizes.includes(line.size));

  function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setError(save({ ...product, ...fields, sizes }) || '');
  }

  return <Dialog title={c.editing} close={close}>
    <form className={styles.form} onSubmit={submit}>
      <div className={styles.preview}>
        <img src={product.image} alt="" />
        <div><b>{product.brand}</b><span>{product.sku || product.id}</span></div>
      </div>
      <label>{c.name}<input name="model" defaultValue={product.model} maxLength={64} required /></label>
      <div className={styles.prices}>
        <label>{c.price}<input name="price" inputMode="decimal" defaultValue={product.price} required /></label>
        <label>{c.oldPrice}<input name="oldPrice" inputMode="decimal" defaultValue={product.oldPrice} required /></label>
      </div>
      <fieldset>
        <legend>{c.sizes}</legend>
        {sizeRange(product).map(size => (
          <button key={size} type="button" aria-pressed={sizes.includes(size)}
            onClick={() => setSizes(old => old.includes(size) ? old.filter(s => s !== size) : [...old, size])}>
            {sizeLabel(size, t)}
          </button>
        ))}
      </fieldset>
      {removed && <span className={styles.warning}>{c.sizeWarning}</span>}
      {error && <span role="alert" className={styles.warning}>{c[error] || t[error]}</span>}
      <button className="button">{c.save}</button>
      {inventory.modifiedIds.has(product.id) &&
        <button type="button" className="under" onClick={reset}>{c.reset}</button>}
    </form>
  </Dialog>;
}

function Confirm({ dialog, close, action }) {
  const { lang, inventory } = useShop();
  const c = copy[lang];
  const { product, type } = dialog;
  const hide = type === 'hide';
  const last = hide && inventory.products.length === 1;
  return <Dialog title={hide ? c.hideTitle : c.resetTitle} close={close}>
    {product && <b className={styles.label}>{product.brand} {product.model}</b>}
    <p>{last ? c.lastItem : hide ? c.hideText : c.resetText}</p>
    <div className={styles.confirm}>
      <button data-focus className="under" onClick={close}>{c.cancel}</button>
      {!last && <button className="button" onClick={action}>{hide ? c.hide : c.confirmReset}</button>}
    </div>
  </Dialog>;
}

function Row({ item, open, restore }) {
  const { lang, t, inventory } = useShop();
  const c = copy[lang];
  const name = item.brand + ' ' + item.model;
  const toggle = item.hidden ? c.show : c.hide;
  return <li className={styles.row} data-hidden={item.hidden}>
    <img alt="" src={item.image} loading="lazy" />
    <div className={styles.label}>
      {item.hidden ? <b>{name}</b> : <a href={productUrl(item.id)}>{name}</a>}
      <span>{item.sku || item.id}{inventory.modifiedIds.has(item.id) && ' · ' + c.modified}</span>
    </div>
    <div className={styles.price}>
      <b>{priceLabel(item.price, lang)}</b>
      <del>{priceLabel(item.oldPrice, lang)}</del>
    </div>
    <div className={styles.sizes}>{item.sizes.map(s => sizeLabel(s, t)).join(' · ')}</div>
    <div className={styles.actions}>
      <button className={styles.edit} aria-label={c.edit + ' ' + name} onClick={() => open({ type: 'edit', product: item })}>
        <Pencil aria-hidden="true" /><span>{c.edit}</span>
      </button>
      <button className="icon" title={toggle} aria-label={toggle + ' ' + name}
        onClick={() => item.hidden ? restore({ ...item, hidden: false }) : open({ type: 'hide', product: item })}>
        {item.hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </button>
    </div>
  </li>;
}

export default function Admin() {
  const { t, lang, inventory } = useShop();
  const { all, products, modifiedIds } = inventory;
  const c = copy[lang];
  const [dialog, open] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState(null);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(timeout);
  }, [notice]);
  const counts = { all: all.length, visible: products.length, hidden: all.length - products.length, edited: modifiedIds.size };
  const rows = all.filter(item => {
    if ((filter === 'hidden' && !item.hidden) || (filter === 'visible' && item.hidden)) return false;
    if (filter === 'edited' && !modifiedIds.has(item.id)) return false;
    return matchesQuery(item, query, t) || item.id.toLowerCase().includes(query.toLowerCase());
  });
  const close = () => open(null);

  function save(changed) {
    const error = inventory.save(changed);
    if (error) return error;
    setNotice({ key: 'saved' });
    close();
  }

  function confirm() {
    if (dialog.type === 'hide') return save({ ...dialog.product, hidden: true });
    inventory.reset(dialog.product?.id);
    setNotice({ key: 'resetDone' });
    close();
  }

  return <section className={`wrap ${account.page}`}>
    <a className="under" href="#/account">{t.account}</a>
    <h1 className={styles.title}>{t.admin}</h1>
    <p>{c.editNote}</p>
    <div className={styles.tools}>
      <label className={styles.search}>
        <Search aria-hidden="true" />
        <input type="search" aria-label={t.search} placeholder={t.placeholder} value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <button className={styles.reset} disabled={!modifiedIds.size} onClick={() => open({ type: 'reset' })}>
        <RotateCcw aria-hidden="true" />{c.resetAll}
      </button>
    </div>
    <div className={styles.filters}>
      {Object.entries(counts).map(([key, count]) =>
        <button key={key} aria-pressed={key === filter} onClick={() => setFilter(key)}>
          {key === 'all' ? t.all : c[key]} <span>{count}</span>
        </button>)}
    </div>
    <span role="status" className={styles.notice}>{c[notice?.key]}</span>
    <ul className={styles.list}>
      {rows.map(item => <Row key={item.id} item={item} open={open} restore={save} />)}
    </ul>
    {!rows.length && <div className={account.empty}>
      <p>{c.noResults}</p>
      <button className="under" onClick={() => { setFilter('all'); setQuery(''); }}>{t.reset}</button>
    </div>}
    {dialog && (dialog.type === 'edit'
      ? <EditProduct product={dialog.product} save={save} close={close}
        reset={() => open({ type: 'reset', product: dialog.product })} />
      : <Confirm dialog={dialog} close={close} action={confirm} />)}
  </section>;
}
