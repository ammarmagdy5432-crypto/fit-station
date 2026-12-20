import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ar } from './ar';
import { en } from './en';

const I18nContext = createContext(null);

const DICTIONARIES = { ar, en };

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('fs_lang');
    return saved === 'en' || saved === 'ar' ? saved : 'ar';
  });

  useEffect(() => {
    localStorage.setItem('fs_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo(() => {
    const dict = DICTIONARIES[lang] || ar;
    const t = (key, fallback = key) => {
      const parts = key.split('.');
      let cur = dict;
      for (const p of parts) {
        if (cur && typeof cur === 'object' && p in cur) {
          cur = cur[p];
        } else {
          return fallback;
        }
      }
      return cur;
    };

    const pick = (arVal, enVal) => (lang === 'ar' ? arVal : enVal);
    const toggleLang = () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));

    return { lang, isRTL: lang === 'ar', setLang, toggleLang, t, pick };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
