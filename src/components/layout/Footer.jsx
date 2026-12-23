import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { departments } from '../../catalog/categories.js';
import { catalogUrl } from '../../app/routes.js';
import { useShop } from '../../app/ShopContext.js';
import SavedLink from './SavedLink.jsx';
import Language from './Language.jsx';
import Logo from './Logo.jsx';
import './Footer.css';

function FooterGroup({ title, children }) {
  const [open, setOpen] = useState(false);
  return <div className={'footer-group' + (open ? ' open' : '')}>
    <h3>{title}</h3>
    <button aria-expanded={open} onClick={() => setOpen(!open)}>{title}<ChevronDown /></button>
    <div>{children}</div>
  </div>;
}

export default function Footer() {
  const { t, show, filters } = useShop();
  return <footer>
    <div className="wrap">
      <div className="footer-top">
        <div className="footer-logo"><Logo /><p>{t.tagline}</p></div>
        <FooterGroup title={t.catalog}>
          {departments.filter(key => filters.category.includes(key)).map(category => (
            <a key={category} href={catalogUrl({ category })}>{t[category]}</a>
          ))}
          <a href={catalogUrl()}>{t.allOffers}</a>
        </FooterGroup>
        <FooterGroup title={t.offers}>
          <a href={catalogUrl({ reduced: 'today' })}>{t.today}</a>
          <a href={catalogUrl({ sort: 'latest' })}>{t.fresh}</a>
          <a href={catalogUrl({ discount: '50' })}>{t.half}</a>
          <button onClick={() => show('brands')}>{t.brands}</button>
        </FooterGroup>
        <FooterGroup title="DealPoint">
          <button onClick={() => show('about')}>{t.about}</button>
          <button onClick={() => show('guide')}>{t.guide}</button>
          <SavedLink />
          <a href="#/account">{t.account}</a>
          <a href="#/bag">{t.bag}</a>
          <a href="#/admin">{t.admin}</a>
        </FooterGroup>
      </div>
      <div className="footer-end"><span>© 2026 DealPoint</span><p className="demo-disclosure">{t.demoInfo}</p><Language footer /></div>
    </div>
  </footer>;
}
