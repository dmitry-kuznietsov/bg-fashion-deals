import { useEffect, useState } from 'react';
import { translations, languages } from '../i18n/index.js';
import { read, write } from './storage.js';

export function useLanguage() {
  const [lang, setLang] = useState(() => {
    const saved = read('dealpoint-demo-language');
    if (languages.includes(saved)) return saved;
    const browser = navigator.language.slice(0, 2);
    return languages.includes(browser) ? browser : 'bg';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    write('dealpoint-demo-language', lang);
  }, [lang]);

  return { t: translations[lang], lang, setLang };
}
