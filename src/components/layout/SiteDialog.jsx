import Brands, { BrandTitle } from '../brands/Brands.jsx';
import { useShop } from '../../app/ShopContext.js';
import Dialog from '../Dialog/Dialog.jsx';
import Menu from './Menu.jsx';
import './SiteDialog.css';

export default function SiteDialog({ name, close }) {
  const { t } = useShop();
  if (name === 'menu' || name === 'search') return <Menu close={close} search={name === 'search'} />;
  return <Dialog title={name === 'brands' ? <BrandTitle /> : t[name]} close={close}>
    {name === 'brands' && <Brands />}
    {name === 'about' && <><p>{t.demoInfo}</p><p>{t.local}</p></>}
    {name === 'guide' && <><p>{t.steps}</p><p>{t.local}</p></>}
  </Dialog>;
}
