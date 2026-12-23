import { useMemo, useState } from 'react';
import { ShopContext } from './ShopContext.js';
import { useLanguage } from './useLanguage.js';
import { usePriceHistory } from './usePriceHistory.js';
import { useFavourites } from './useFavourites.js';
import { brandDirectory, catalogData } from '../catalog/catalog.js';
import { useNavigation } from './useNavigation.js';
import { useInventory } from '../pages/Account/useInventory.js';
import { useBag } from '../pages/Bag/useBag.js';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import SiteDialog from '../components/layout/SiteDialog.jsx';
import Home from '../pages/Home/Home.jsx';
import Catalog from '../pages/Catalog/Catalog.jsx';
import Product from '../pages/Product/Product.jsx';
import Saved from '../pages/Saved/Saved.jsx';
import Bag from '../pages/Bag/Bag.jsx';
import Checkout from '../pages/Bag/Checkout.jsx';
import Account from '../pages/Account/Account.jsx';
import Admin from '../pages/Account/Admin.jsx';
import NotFound from '../pages/NotFound/NotFound.jsx';

const pages = { home: Home, catalog: Catalog, product: Product, saved: Saved, bag: Bag,
  checkout: Checkout, account: Account, admin: Admin, missing: NotFound };

export default function App({ products }) {
  const [panel, show] = useState(null);
  const language = useLanguage();
  const inventory = useInventory(products);
  const catalog = useMemo(() => catalogData(inventory.products), [inventory.products]);
  const favourites = useFavourites(inventory.all);
  const bag = useBag(catalog.products);
  const brands = useMemo(() => brandDirectory(catalog), [catalog]);
  const priced = usePriceHistory(catalog);
  const { hash, route } = useNavigation(priced, language.t, show);
  const Page = pages[route.page];

  return <ShopContext.Provider value={{ ...priced, brands, ...language, ...favourites, bag, inventory, route, show }}>
    <Header home={route.page === 'home'} />
    <main key={hash} tabIndex={-1}>
      <Page {...route} />
    </main>
    <Footer key={hash + '-footer'} />
    {panel && <SiteDialog key={panel} name={panel} close={() => show(null)} />}
  </ShopContext.Provider>;
}
