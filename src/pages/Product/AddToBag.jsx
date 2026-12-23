import { useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import { sizeLabel } from '../../catalog/format.js';
import styles from './AddToBag.module.css';

export default function AddToBag({ product, size }) {
  const { t, bag } = useShop();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(0);
  const current = bag.quantity(product.id, size);
  const remaining = bag.limit - current;
  const full = remaining <= 0;

  function change(amount) {
    setQuantity(quantity + amount);
    setAdded(0);
  }

  function add() {
    if (bag.add(product, size, quantity)) {
      setAdded(quantity);
      setQuantity(1);
    }
  }

  return <>
    <div className={styles.actions}>
      <div className={styles.stepper} role="group" aria-label={t.quantity}>
        <button type="button" disabled={quantity <= 1} aria-label={t.less} onClick={() => change(-1)}>
          <Minus aria-hidden="true" />
        </button>
        <output aria-label={t.quantity}>{quantity}</output>
        <button type="button" disabled={!size || quantity >= remaining} aria-label={t.more} onClick={() => change(1)}>
          <Plus aria-hidden="true" />
        </button>
      </div>
      <button type="button" className={`button ${styles.add}`} disabled={!size || full} data-added={added > 0} onClick={add}>
        {added ? <Check aria-hidden="true" /> : <ShoppingBag aria-hidden="true" />}
        {size ? t.addToBag : t.soldOut}
      </button>
    </div>
    <div className={styles.feedback} role="status" aria-atomic="true">
      {added > 0 && <span key={current}>
        <Check aria-hidden="true" />{t.addedToBag} · {added} × {sizeLabel(size, t)}
      </span>}
      {full && <span>{t.bagLimit}</span>}
      {(added > 0 || full) && <a href="#/bag">{t.openBag}</a>}
    </div>
  </>;
}
