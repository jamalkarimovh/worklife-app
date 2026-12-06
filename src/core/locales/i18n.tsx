import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { LanguageCode } from '../countryConfig.ts';
import { storageGetString, storageSet } from '../storage.ts';
import { azTranslations, type TranslationKey } from './az.ts';
import { enTranslations } from './en.ts';
import { ruTranslations } from './ru.ts';

interface I18nContextValue {
  locale: LanguageCode;
  setLocale: (next: LanguageCode) => void;
  t: (key: TranslationKey | string, vars?: Record<string, string | number>) => string;
}

const DICTS: Record<LanguageCode, Record<string, string>> = {
  az: azTranslations,
  ru: ruTranslations,
  en: enTranslations,
};

const LOCALE_STORAGE_KEY = 'worklife_locale_v1';
const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LanguageCode>(() => {
    const saved = storageGetString(LOCALE_STORAGE_KEY);
    if (saved === 'az' || saved === 'ru' || saved === 'en') return saved;
    return 'az';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    storageSet(LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  const setLocale = useCallback((next: LanguageCode) => {
    setLocaleState(next);
  }, []);

  const t = useCallback(
    (key: TranslationKey | string, vars?: Record<string, string | number>): string => {
      let template = DICTS[locale]?.[key] ?? DICTS.az[key as TranslationKey] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          template = template.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
        }
      }
      return template;
    },
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
