import { useEffect, useRef, useState } from 'react';
import { Menu, Search, UserRound } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import Language from './Language.jsx';
import Logo from './Logo.jsx';
import Navigation from './Navigation.jsx';
import BagLink from './BagLink.jsx';
import SavedLink from './SavedLink.jsx';
import './Header.css';

export default function Header({ home }) {
  const { t, show } = useShop();
  const announcement = useRef(null);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setPinned(!entry.isIntersecting));
    observer.observe(announcement.current);
    return () => observer.disconnect();
  }, []);

  return <>
    <div ref={announcement} className={'announcement' + (home ? '' : ' inner')}>
      <button type="button" aria-haspopup="dialog" onClick={() => show('about')}>
        <strong>{t.demo}</strong>
        <span className="demo-payment">{t.demoNote}</span>
        <span>{t.demoImages}</span>
        <span className="demo-details">{t.demoDetails}</span>
      </button>
    </div>
    <header data-home={home} data-pinned={pinned} className={home && !pinned ? 'overlay' : ''}>
      <div className="wrap header">
        <button className="burger icon nav-action" aria-haspopup="dialog" aria-label={t.menu} onClick={() => show('menu')}><Menu /></button>
        <Logo />
        <nav aria-label={t.menu}><Navigation /></nav>
        <button className="search nav-action" aria-label={t.search} onClick={() => show('search')}><Search /><span>{t.search}</span></button>
        <a className="account nav-action" href="#/account" aria-label={t.account} title={t.account}><UserRound aria-hidden="true" /></a>
        <SavedLink header />
        <BagLink />
        <Language />
      </div>
    </header>
  </>;
}
