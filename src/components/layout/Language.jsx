import { Globe } from 'lucide-react';
import { languages } from '../../i18n/index.js';
import { useShop } from '../../app/ShopContext.js';
import Picker from '../Picker/Picker.jsx';
import styles from './Language.module.css';

const names = { bg: 'Български', en: 'English', ru: 'Русский' };

export default function Language({ footer = false, drawer = false }) {
  const { t, lang, setLang } = useShop();
  if (footer || drawer) return <div role="group" aria-label={t.language}
    className={drawer ? styles.segmented : 'languages'}>
    {languages.map(code => (
      <button key={code} type="button" lang={code} aria-label={names[code]}
        aria-pressed={lang === code} onClick={() => setLang(code)}>
        {code.toUpperCase()}
      </button>
    ))}
  </div>;

  return <div className={styles.switcher}>
    <Picker name="language" label={t.language + ' · ' + names[lang]} value={lang}
      choices={languages} format={code => names[code]} align="end" onChange={setLang}
      displayValue={<><Globe aria-hidden="true" />{lang.toUpperCase()}</>} />
  </div>;
}
