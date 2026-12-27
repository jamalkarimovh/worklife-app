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

export interface SeoLocaleMetadata {
  title: string;
  description: string;
  ogLocale: string;
}

export const SEO_METADATA_BY_LOCALE: Record<LanguageCode, SeoLocaleMetadata> = {
  az: {
    title: 'WorkLife — İşsahibi, Usta, Market və Kuryer Platforması',
    description:
      'Azərbaycanın 40 şəhər və rayonunu əhatə edən İşsahibi, Usta, Market və Kuryer platforması. Real avtomobil yolu marşrutu, QR və PIN təhlükəsizliyi.',
    ogLocale: 'az_AZ',
  },
  tr: {
    title: 'WorkLife — İşveren, Usta, Market ve Kurye Platformu',
    description:
      'Azerbaycan genelinde 40 şehir ve bölgeyi kapsayan İşveren, Usta, Market ve Kurye platformu. Gerçek yol rotası, QR ve PIN güvenliği.',
    ogLocale: 'tr_TR',
  },
  ru: {
    title: 'WorkLife — Платформа Заказчиков, Мастеров, Маркетов и Курьеров',
    description:
      'Единая платформа для заказчиков, мастеров, строительных маркетов и курьеров в 40 городах Азербайджана. Реальные маршруты, QR и PIN защита.',
    ogLocale: 'ru_RU',
  },
  en: {
    title: 'WorkLife — Employer, Craftsman, Market & Courier Platform',
    description:
      'Unified digital platform connecting employers, craftsmen, supply markets, and couriers across 40 cities in Azerbaijan with real road routing, QR & PIN security.',
    ogLocale: 'en_US',
  },
};

function upsertMetaTag(attrName: 'name' | 'property', attrValue: string, content: string): void {
  if (typeof document === 'undefined' || !document.head) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeoMetadataForLocale(locale: LanguageCode): void {
  if (typeof document === 'undefined') return;
  const meta = SEO_METADATA_BY_LOCALE[locale] ?? SEO_METADATA_BY_LOCALE.az;
  document.documentElement.lang = locale;
  const translatedTitle = translateForLocale(locale, 'app.pageTitle');
  const title = translatedTitle && translatedTitle !== 'app.pageTitle' ? translatedTitle : meta.title;
  document.title = title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:locale', meta.ogLocale);
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', meta.description);
}

export function getCurrentLocale(): LanguageCode {
  if (typeof window !== 'undefined' && window.location?.search) {
    const langParam = new URLSearchParams(window.location.search).get('lang')?.trim().toLowerCase();
    if (langParam === 'az' || langParam === 'tr' || langParam === 'ru' || langParam === 'en') {
      return langParam;
    }
  }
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
    applySeoMetadataForLocale(locale);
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
