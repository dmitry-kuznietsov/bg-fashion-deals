import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useShop } from '../../app/ShopContext.js';
import './ProductPhoto.css';

export default function ProductPhoto({ product, source = product.image, alt = '', ...props }) {
  const { t } = useShop();
  const [failed, setFailed] = useState(false);
  if (!source || failed) return <span className="photo-unavailable" role="img" aria-label={t.photoMissing}>
    <ImageOff aria-hidden="true" /><span>{t.photoMissing}</span>
  </span>;
  return <img {...props} alt={alt} src={source} decoding="async" onError={() => setFailed(true)} />;
}
