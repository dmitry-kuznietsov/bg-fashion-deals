import { ChevronDown, Heart, Package, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import { productUrl } from '../../app/routes.js';
import { priceLabel, sizeLabel } from '../../catalog/format.js';
import { copy as bagCopy } from '../Bag/copy.js';
import { copy } from './copy.js';
import styles from './Account.module.css';

function OrderItem({ item, product }) {
  const { t, lang } = useShop();
  const label = <><b>{product?.brand ?? item.brand}</b> {item.model}</>;
  return <li className={styles.item}>
    {product && <img loading="lazy" src={product.image} alt="" />}
    <div>
      {product && !product.hidden ? <a href={productUrl(product.id, item.size)}>{label}</a> : <>{label} · {copy[lang].unavailable}</>}
      <span>{sizeLabel(item.size, t)} · {item.quantity} × {priceLabel(item.price, lang)}</span>
    </div>
    <strong>{priceLabel(item.price * item.quantity, lang)}</strong>
  </li>;
}

function Order({ order, products }) {
  const { t, lang } = useShop();
  const c = bagCopy[lang];
  const date = new Date(order.createdAt).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });
  const price = amount => priceLabel(amount, lang);
  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return <details className={styles.order}>
    <summary>
      <span><b>{c.order} {order.id}</b><time dateTime={order.createdAt}>{date}</time></span>
      <b>{price(order.total)}</b>
      <ChevronDown aria-hidden="true" />
    </summary>
    <ul>
      {order.items.map((item, index) =>
        <OrderItem key={index} item={item} product={products.get(item.id)} />)}
    </ul>
    <div className={styles.summary}>
      <p>{c[order.delivery]} · {c[order.payment]}</p>
      <dl>
        <dt>{c.subtotal}</dt><dd>{price(subtotal)}</dd>
        {order.discount > 0 && <><dt>{t.discount}</dt><dd>−{price(order.discount)}</dd></>}
        <dt>{c.delivery}</dt><dd>{order.shipping ? price(order.shipping) : c.free}</dd>
        <dt><b>{c.total}</b></dt><dd><b>{price(order.total)}</b></dd>
      </dl>
    </div>
  </details>;
}

export default function Account() {
  const { t, lang, inventory, favourites, bag } = useShop();
  const c = copy[lang];
  const products = new Map(inventory.all.map(p => [p.id, p]));
  return <section className={`wrap ${styles.page}`}>
    <h1>{t.account}</h1>
    <p>{c.profileNote}</p>
    <nav className={styles.links} aria-label={t.account}>
      <a href="#/saved"><Heart aria-hidden="true" />{t.saved}<span>{favourites.length}</span></a>
      <a href="#/bag"><ShoppingBag aria-hidden="true" />{t.bag}<span>{bag.count}</span></a>
      <a href="#/admin"><SlidersHorizontal aria-hidden="true" />{t.admin}</a>
    </nav>
    <h2>{bagCopy[lang].orders} <span>{bag.orders.length}</span></h2>
    {bag.orders.length
      ? bag.orders.map(order => <Order key={order.id} order={order} products={products} />)
      : <div className={styles.empty}>
        <Package aria-hidden="true" />
        <h3>{c.noOrders}</h3>
        <p>{c.tryOrder}</p>
        <a className="button" href="#/catalog">{t.explore}</a>
      </div>}
  </section>;
}
