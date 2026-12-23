import { useEffect, useRef } from 'react';
import { ChevronLeft, X } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import './Dialog.css';

export default function Dialog({ title, children, close, back, actions, className = '' }) {
  const { t } = useShop();
  const ref = useRef(null);
  useEffect(() => {
    const modal = ref.current;
    modal.showModal();
    modal.querySelector('[data-focus]')?.focus();
    return () => modal.close();
  }, []);

  function cancel(event) {
    if (!back) return close();
    event.preventDefault();
    back();
  }

  return <dialog ref={ref} aria-labelledby="modal-heading" onCancel={cancel}
    onClick={e => { if (e.target === e.currentTarget || e.target.closest('a')) close(); }}>
    <div className={'dialog-content ' + className}>
      <div className="row">
        {back && <button className="icon" aria-label={t.back} onClick={back} autoFocus><ChevronLeft /></button>}
        <h2 id="modal-heading">{title}</h2>
        {actions}
        <button className="icon" aria-label={t.close} onClick={close}><X /></button>
      </div>
      {children}
    </div>
  </dialog>;
}
