import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  APP_PAGE_TITLE,
  AppLanguage,
  loadSavedLanguage,
  saveLanguage,
} from './locale';

interface LanguageContextValue {
  lang: AppLanguage;
  isRtl: boolean;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  tr: (he: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => loadSavedLanguage());

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    saveLanguage(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AppLanguage = prev === 'he' ? 'en' : 'he';
      saveLanguage(next);
      return next;
    });
  }, []);

  const tr = useCallback((he: string, en: string) => (lang === 'en' ? en : he), [lang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
      document.title = APP_PAGE_TITLE[lang];
    }
  }, [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isRtl: lang === 'he',
        setLang,
        toggleLang,
        tr,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'he',
      isRtl: true,
      setLang: () => {},
      toggleLang: () => {},
      tr: (he) => he,
    };
  }
  return ctx;
}
