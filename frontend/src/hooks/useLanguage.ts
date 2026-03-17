import { useState, useEffect } from 'react';
import { Language, getTranslation } from '../i18n/translations';

export function useLanguage() {
  const [language, setLanguage] = useState<Language>('en');

  useEffect(() => {
    const saved = localStorage.getItem('language') as Language;
    if (saved) {
      setLanguage(saved);
    } else {
      const browserLang = navigator.language.split('-')[0];
      if (browserLang === 'zh') {
        setLanguage('zh');
      } else if (browserLang === 'ko') {
        setLanguage('ko');
      } else {
        setLanguage('en');
      }
    }
  }, []);

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem('language', lang);
  };

  const t = (path: string) => getTranslation(language, path);

  return { language, changeLanguage, t };
}
