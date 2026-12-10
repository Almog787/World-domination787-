import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface LanguageSwitchProps {
  variant?: 'compact' | 'card';
}

export const LanguageSwitch: React.FC<LanguageSwitchProps> = ({ variant = 'compact' }) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={lang === 'he' ? 'בחירת שפה' : 'Language selector'}
      className={`inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 shrink-0 whitespace-nowrap ${
        variant === 'card' ? 'shadow-xs' : ''
      }`}
    >
      <Globe className="w-3.5 h-3.5 text-slate-500 mx-1.5 shrink-0" />
      <button
        type="button"
        onClick={() => setLang('he')}
        className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap ${
          lang === 'he'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        עברית
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap ${
          lang === 'en'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
};
