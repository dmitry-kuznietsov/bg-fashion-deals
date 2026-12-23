import { useEffect, useLayoutEffect, useState } from 'react';
import { parseRoute } from './routes.js';

export function useNavigation(catalog, t, show) {
  const [hash, setHash] = useState(location.hash);
  const route = parseRoute(hash, catalog);
  const title = route.product ? route.product.brand + ' ' + route.product.model :
    ({ home: t.heroTitle, catalog: route.params?.reduced ? t.today : t.catalog, saved: t.saved,
      bag: t.bag, checkout: t.checkoutTitle, account: t.account, admin: t.admin, missing: t.missing })[route.page];

  useEffect(() => {
    document.title = title + ' | DealPoint';
  }, [title]);

  useEffect(() => {
    history.scrollRestoration = 'manual';
    function change() {
      show(null);
      setHash(location.hash);
    }
    function remember(e) {
      const link = e.target.closest('a[href^="#/"]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (link.hash === location.hash) {
        window.scrollTo(0, 0);
        show(null);
      } else {
        history.replaceState({ ...history.state, top: window.scrollY }, '');
      }
    }
    window.addEventListener('hashchange', change);
    document.addEventListener('click', remember, true);
    return () => {
      window.removeEventListener('hashchange', change);
      document.removeEventListener('click', remember, true);
      history.scrollRestoration = 'auto';
    };
  }, [show]);
  useLayoutEffect(() => {
    window.scrollTo(0, history.state?.top || 0);
    document.querySelector('main')?.focus({ preventScroll: true });
  }, [hash]);

  return { hash, route };
}
