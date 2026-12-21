import React, { createContext, useContext, useEffect } from 'react';
import { ar } from './ar';

const I18nContext = createContext(null);

function resolvePath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function I18nProvider({ children }) {
  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
  }, []);

  const t = (key) => {
    const val = resolvePath(ar, key);
    return val !== undefined ? val : key;
  };

  const pick = (arVal, enVal) => arVal || enVal || '';

  return (
    <I18nContext.Provider
      value={{
        lang: 'ar',
        isRTL: true,
        setLang: () => {},
        toggleLang: () => {},
        t,
        pick,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
