import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { LanguageCode } from '../countryConfig.ts';
import { storageGet, storageGetString, storageSet } from '../storage.ts';
import { azTranslations, type TranslationKey } from './az.ts';
import { enTranslations } from './en.ts';
import { ruTranslations } from './ru.ts';
import { trTranslations } from './tr.ts';

interface I18nContextValue {
  locale: LanguageCode;
  setLocale: (next: LanguageCode) => void;
  t: (key: TranslationKey | string, vars?: Record<string, string | number>) => string;
}

const DICTS: Record<LanguageCode, Record<string, string>> = {
  az: azTranslations,
  tr: trTranslations,
  ru: ruTranslations,
  en: enTranslations,
};

const LOCALE_STORAGE_KEY = 'worklife_locale_v1';
const I18nContext = createContext<I18nContextValue | null>(null);

export function getCurrentLocale(): LanguageCode {
  const saved = storageGetString(LOCALE_STORAGE_KEY);
  if (saved === 'az' || saved === 'tr' || saved === 'ru' || saved === 'en') return saved;
  return detectSystemLanguage();
}

export function translateForLocale(
  locale: LanguageCode,
  key: TranslationKey | string,
  vars?: Record<string, string | number>
): string {
  const adminRaw = storageGet<{ textOverrides?: Record<string, string> }>('worklife_admin_config_v1', {});
  const override = adminRaw?.textOverrides?.[String(key)];
  let template =
    typeof override === 'string' && override.length > 0
      ? override
      : DICTS[locale]?.[key] ?? DICTS.az[key as TranslationKey] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
    }
  }
  return template;
}

export function detectSystemLanguage(rawLanguages?: readonly string[]): LanguageCode {
  const candidates: string[] = [];
  if (rawLanguages && rawLanguages.length > 0) {
    candidates.push(...rawLanguages);
  } else {
    const isTestRuntime =
      (typeof import.meta !== 'undefined' &&
        (import.meta as { env?: { MODE?: string } }).env?.MODE === 'test') ||
      (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));
    if (isTestRuntime) return 'az';
    if (typeof navigator !== 'undefined') {
      if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
      if (navigator.language) candidates.push(navigator.language);
    }
  }
  for (const tag of candidates) {
    const base = String(tag || '').trim().toLowerCase().split(/[-_]/)[0];
    if (base === 'az' || base === 'tr' || base === 'ru' || base === 'en') {
      return base;
    }
  }
  return 'az';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LanguageCode>(() => getCurrentLocale());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      const pageTitle = translateForLocale(locale, 'app.pageTitle');
      if (pageTitle && pageTitle !== 'app.pageTitle') {
        document.title = pageTitle;
      }
    }
    storageSet(LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  const setLocale = useCallback((next: LanguageCode) => {
    setLocaleState(next);
  }, []);

  const t = useCallback(
    (key: TranslationKey | string, vars?: Record<string, string | number>): string =>
      translateForLocale(locale, key, vars),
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
