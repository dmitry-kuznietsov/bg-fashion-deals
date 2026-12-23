import { useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { catalogUrl, productUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import { selectOffers } from '../../catalog/selectOffers.js';
import { priceLabel } from '../../catalog/format.js';
import ProductPhoto from '../offers/ProductPhoto.jsx';
import './Search.css';

export default function Search({ children }) {
  const { t, lang, show, products } = useShop();
  const [query, setQuery] = useState('');
  const q = query.trim();
  const matches = q ? selectOffers(products, { q }, t) : [];
  return <>
    <form className="search-box" onSubmit={event => {
      event.preventDefault();
      show(null);
      window.location.hash = catalogUrl({ q });
    }}>
      <input data-focus type="search" maxLength="100" placeholder={t.placeholder} aria-label={t.search}
        value={query} onChange={e => setQuery(e.target.value)} />
      <button className="icon" aria-label={t.search}><SearchIcon /></button>
    </form>
    {q && (matches.length ? <>
      {matches.slice(0, 5).map(p => (
        <a className="match" key={p.id} href={productUrl(p.id)}>
          <ProductPhoto product={p} width="58" height="58" />
          {p.brand} {p.model}<strong>{priceLabel(p.price, lang)}</strong>
        </a>
      ))}
      <a className="button" href={catalogUrl({ q })}>{t.show} ({matches.length})</a>
    </> : <p role="status">{t.empty}</p>)}
    {!q && children}
  </>;
}
