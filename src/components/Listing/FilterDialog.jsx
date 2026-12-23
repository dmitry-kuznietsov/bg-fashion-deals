import { useState } from 'react';
import { useShop } from '../../app/ShopContext.js';
import { catalogUrl } from '../../app/routes.js';
import { selectOffers } from '../../catalog/selectOffers.js';
import { filterLabel } from '../../catalog/format.js';
import Dialog from '../Dialog/Dialog.jsx';
import Picker from '../Picker/Picker.jsx';
import styles from './Listing.module.css';

export default function FilterDialog({ params, pool, saved, close }) {
  const { t, filters } = useShop();
  const [draft, setDraft] = useState(params);
  const matching = selectOffers(pool, { ...draft, size: '', sort: '' }, t);
  const sizes = new Set(matching.flatMap(p => p.sizes));
  const count = draft.size ? matching.filter(p => p.sizes.includes(draft.size)).length : matching.length;
  return <Dialog className={styles.filterDialog} title={t.filters} close={close}>
    <div className={styles.fields}>
      {Object.entries(filters).filter(([key, choices]) => key !== 'store' || choices.length > 1).map(([key, choices]) => (
        <div className={styles.field} key={key}>
          <span>{t[key]}</span>
          <Picker name={key} label={t[key]} choices={['', ...choices.filter(value => key !== 'size' || sizes.has(value) || value === draft.size)]} value={draft[key] || ''}
            format={value => value ? filterLabel(key, value, t) : t.all}
            onChange={value => setDraft({ ...draft, [key]: value })} />
        </div>
      ))}
    </div>
    <div className="row">
      <button className="under" onClick={() => setDraft({ sort: draft.sort, reduced: params.reduced })}>{t.clear}</button>
      <a className="button" href={catalogUrl(draft, saved)}>{t.show} ({count})</a>
    </div>
  </Dialog>;
}
