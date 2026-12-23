import { useLayoutEffect, useRef, useState } from 'react';
import { Banknote, Check, CreditCard, Store, Truck } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import { priceLabel } from '../../catalog/format.js';
import { deliveryOptions, paymentOptions } from './bag.js';
import { EmptyBag, Summary } from './Bag.jsx';
import { copy } from './copy.js';
import styles from './Bag.module.css';

const icons = { pickup: Store, courier: Truck, card: CreditCard, cash: Banknote };

function Choices({ name, options, value, onChange }) {
  const { lang } = useShop();
  const c = copy[lang];
  return <fieldset className={styles.choices}>
    <legend>{c[name]}</legend>
    {options.map(option => {
      const Icon = icons[option];
      return <label key={option}>
        <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} />
        <Icon aria-hidden="true" />
        <span><b>{c[option]}</b><small>{c[option + 'Hint']}</small></span>
        {name === 'delivery' && <strong>{deliveryOptions[option] ? priceLabel(deliveryOptions[option], lang) : c.free}</strong>}
      </label>;
    })}
  </fieldset>;
}

function Receipt({ order }) {
  const { lang } = useShop();
  const c = copy[lang];
  const title = useRef(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    title.current.focus({ preventScroll: true });
  }, []);
  return <section className={`wrap ${styles.receipt}`}>
    <div className={styles.check}><Check aria-hidden="true" /></div>
    <h1 tabIndex={-1} ref={title}>{c.success}</h1>
    <p>{c.order} <b>{order.id}</b> · <b>{priceLabel(order.total, lang)}</b></p>
    <p>{c.done}<br />{c.notice}</p>
    <a className="button" href="#/account">{c.orders}</a>
    <a className="under" href="#/catalog">{c.keep}</a>
  </section>;
}

export default function Checkout() {
  const { lang, bag } = useShop();
  const [payment, setPayment] = useState('card');
  const [order, setOrder] = useState(null);
  const c = copy[lang];
  if (order) return <Receipt order={order} />;
  if (!bag.count) return <EmptyBag />;

  return <div className={`wrap ${styles.page}`}>
    <div className={styles.layout}>
      <section>
        <h1>{c.details}</h1>
        <Choices name="delivery" options={Object.keys(deliveryOptions)} value={bag.delivery} onChange={bag.setDelivery} />
        <Choices name="payment" options={paymentOptions} value={payment} onChange={setPayment} />
      </section>
      <Summary checkingOut onSubmit={() => setOrder(bag.submit(payment))} />
    </div>
  </div>;
}
