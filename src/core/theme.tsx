import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  DEFAULT_ADMIN_CONFIG,
  loadAdminConfig,
  updateAdminAppTheme,
  type AdminAppThemeId,
} from '../services/store/adminStore.ts';
import { subscribeWorkLifeState } from '../services/store/eventBus.ts';
import { storageGetString, storageSet } from './storage.ts';

export type ThemeMode = 'light' | 'dark';
export type ThemePresetId = 'teal' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  description: string;
  primaryHex: string;
  strongHex: string;
  surfaceTintHex: string;
}

export interface AdminAppThemeDefinition {
  id: AdminAppThemeId;
  name: string;
  tagline: string;
  eyeComfortBadge: string;
  baseMode: ThemeMode;
  appBgHex: string;
  cardHex: string;
  subCardHex: string;
  borderHex: string;
  primaryHex: string;
  strongHex: string;
  accentHex: string;
  surfaceTintHex: string;
  cardRadiusPx: number;
  borderWidthPx: number;
  iconStrokeWidth: number;
  structureLabel: string;
  iconStyleLabel: string;
  is3d?: boolean;
}

export const ADMIN_APP_THEMES: AdminAppThemeDefinition[] = [
  {
    id: 'midnight-slate',
    name: 'Gecə Mat (Tünd)',
    tagline: 'Sakit dərin göy-boz fon, parlaqlığı azaldılmış göz yormayan gecə quruluşu',
    eyeComfortBadge: 'Koyu Göz Qoruma',
    baseMode: 'dark',
    appBgHex: '#0B1220',
    cardHex: '#131D31',
    subCardHex: '#0E1729',
    borderHex: '#2B3B59',
    primaryHex: '#0D9488',
    strongHex: '#0F766E',
    accentHex: '#38BDF8',
    surfaceTintHex: '#0F2528',
    cardRadiusPx: 14,
    borderWidthPx: 1,
    iconStrokeWidth: 1.75,
    structureLabel: '14px Balanslı Kart',
    iconStyleLabel: '1.75px Xətti İkon',
  },
  {
    id: 'warm-sand',
    name: 'İlıq Gündüz (Açıq)',
    tagline: 'Göz qamaşdırmayan krem-qum gündüz fonu, yumşaq oval kartlar və isti tonlar',
    eyeComfortBadge: 'Açıq Göz Rahatlığı',
    baseMode: 'light',
    appBgHex: '#EFEAE0',
    cardHex: '#FAF7F0',
    subCardHex: '#F3EDE1',
    borderHex: '#D5CBB8',
    primaryHex: '#0F766E',
    strongHex: '#115E59',
    accentHex: '#B45309',
    surfaceTintHex: '#E9E2D2',
    cardRadiusPx: 18,
    borderWidthPx: 1.5,
    iconStrokeWidth: 2.1,
    structureLabel: '18px Yumşaq Oval',
    iconStyleLabel: '2.1px Dolğun İkon',
  },
  {
    id: 'emerald-nordic',
    name: 'Zümrüd Sakit (Kompakt)',
    tagline: 'Dərin meşə-yaşıl mat ton, kəskin memarlıq küncləri və incə texniki xətlər',
    eyeComfortBadge: 'Sakit Kontrast',
    baseMode: 'dark',
    appBgHex: '#091715',
    cardHex: '#102421',
    subCardHex: '#0C1C19',
    borderHex: '#204942',
    primaryHex: '#059669',
    strongHex: '#047857',
    accentHex: '#EAB308',
    surfaceTintHex: '#0E2923',
    cardRadiusPx: 8,
    borderWidthPx: 1.5,
    iconStrokeWidth: 1.5,
    structureLabel: '8px Memarlıq Künclü',
    iconStyleLabel: '1.5px İncə Texniki',
  },
  {
    id: 'royal-obsidian',
    name: 'Zərif Antrasit (Lüks)',
    tagline: 'Yumşaq qrafit-gümüşü arxa plan, geniş kapsul strukturu və vurğulu qalın ikonlar',
    eyeComfortBadge: 'Ultra Mat Gecə',
    baseMode: 'dark',
    appBgHex: '#16141C',
    cardHex: '#211E2B',
    subCardHex: '#1B1824',
    borderHex: '#3D3752',
    primaryHex: '#7C3AED',
    strongHex: '#6D28D9',
    accentHex: '#F59E0B',
    surfaceTintHex: '#272236',
    cardRadiusPx: 22,
    borderWidthPx: 2,
    iconStrokeWidth: 2.25,
    structureLabel: '22px Kapsul Struktur',
    iconStyleLabel: '2.25px Qalın İkon',
  },
  {
    id: 'emerald-gold-ivory',
    name: 'Zümrüd & Qızılı (Açıq)',
    tagline:
      'Əsas fon #F4F5F6, ağ kartlar #FFFFFF, tünd zümrüd naviqasiya #0B4F3F, qızılı çərçivə #D4AF37 və etiket #D4A017',
    eyeComfortBadge: 'Premium Açıq',
    baseMode: 'light',
    appBgHex: '#F4F5F6',
    cardHex: '#FFFFFF',
    subCardHex: '#F8F9FA',
    borderHex: '#D4AF37',
    primaryHex: '#0B4F3F',
    strongHex: '#083B2F',
    accentHex: '#D4A017',
    surfaceTintHex: '#EBF3F0',
    cardRadiusPx: 14,
    borderWidthPx: 1.5,
    iconStrokeWidth: 1.85,
    structureLabel: '14px Qızılı Çərçivə',
    iconStyleLabel: '1.85px Klassik İkon',
  },
  {
    id: 'titanium-3d-pro',
    name: 'Titan 3D Kristal (Premium)',
    tagline:
      'Çoxqatlı 3D titan-şüşə relyef kartlar, fiziki basılan mexaniki düymələr, prizma işıq kənarları və 3D kokpit spidometrləri',
    eyeComfortBadge: '3D Relyef & Dərinlik',
    baseMode: 'dark',
    is3d: true,
    appBgHex: '#070E1A',
    cardHex: '#101D33',
    subCardHex: '#0A1424',
    borderHex: '#38BDF8',
    primaryHex: '#0EA5E9',
    strongHex: '#0284C7',
    accentHex: '#F59E0B',
    surfaceTintHex: '#0D2238',
    cardRadiusPx: 18,
    borderWidthPx: 1.5,
    iconStrokeWidth: 1.95,
    structureLabel: '18px 3D Titan Relyef',
    iconStyleLabel: '1.95px Prizma 3D İkon',
  },
];

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'teal',
    name: 'Okean Firuzəyi',
    description: 'Standart WorkLife peşəkar rəng palitrası',
    primaryHex: '#0D9488',
    strongHex: '#0F766E',
    surfaceTintHex: '#F0FDFA',
  },
  {
    id: 'indigo',
    name: 'Kral Göyü',
    description: 'Modern biznes və korporativ kontrast',
    primaryHex: '#4F46E5',
    strongHex: '#4338CA',
    surfaceTintHex: '#EEF2FF',
  },
  {
    id: 'emerald',
    name: 'Zümrüd Yaşılı',
    description: 'Enerjili ekoloji və sürətli icra tonu',
    primaryHex: '#059669',
    strongHex: '#047857',
    surfaceTintHex: '#ECFDF5',
  },
  {
    id: 'amber',
    name: 'Günəş Qızılı',
    description: 'İsti market və dinamik vitrin üslubu',
    primaryHex: '#D97706',
    strongHex: '#B45309',
    surfaceTintHex: '#FFFBEB',
  },
  {
    id: 'rose',
    name: 'Nar Çiçəyi',
    description: 'Yüksək vurğulu müasir yaradıcı ton',
    primaryHex: '#E11D48',
    strongHex: '#BE123C',
    surfaceTintHex: '#FFF1F2',
  },
  {
    id: 'slate',
    name: 'Qrafit Minimal',
    description: 'Sakit neytral və göz yormayan minimalist stil',
    primaryHex: '#334155',
    strongHex: '#1E293B',
    surfaceTintHex: '#F8FAFC',
  },
];

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  themePreset: ThemePresetId;
  setThemePreset: (preset: ThemePresetId) => void;
  adminAppTheme: AdminAppThemeId;
  applyAdminAppTheme: (themeId: AdminAppThemeId, actorUid?: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_KEY = 'worklife_theme_v1';
const THEME_PRESET_KEY = 'worklife_theme_preset_v1';

function isValidThemePreset(val: string | null): val is ThemePresetId {
  return (
    val === 'teal' ||
    val === 'indigo' ||
    val === 'emerald' ||
    val === 'amber' ||
    val === 'rose' ||
    val === 'slate'
  );
}

export function getAdminAppThemeDef(id: AdminAppThemeId): AdminAppThemeDefinition {
  return ADMIN_APP_THEMES.find((t) => t.id === id) ?? ADMIN_APP_THEMES[0];
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [adminAppTheme, setAdminAppThemeState] = useState<AdminAppThemeId>(() =>
    loadAdminConfig().activeAppTheme
  );

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = storageGetString(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    const cfg = loadAdminConfig();
    if (cfg.updatedAtIso !== DEFAULT_ADMIN_CONFIG.updatedAtIso) {
      return getAdminAppThemeDef(cfg.activeAppTheme).baseMode;
    }
    if (typeof window !== 'undefined') {
      const isNative = Boolean(
        (window as unknown as { WorkLifeNativeBridge?: unknown }).WorkLifeNativeBridge
      );
      if (!isNative && window.innerWidth >= 1024) {
        return 'dark';
      }
    }
    return 'light';
  });

  const [themePreset, setThemePresetState] = useState<ThemePresetId>(() => {
    const saved = storageGetString(THEME_PRESET_KEY);
    return isValidThemePreset(saved) ? saved : 'teal';
  });

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      const cfg = loadAdminConfig();
      setAdminAppThemeState(cfg.activeAppTheme);
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    storageSet(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const activeAppDef = getAdminAppThemeDef(adminAppTheme);
    root.setAttribute('data-wl-app-theme', activeAppDef.id);
    root.style.setProperty('--wl-app-bg', activeAppDef.appBgHex);
    root.style.setProperty('--wl-app-card', activeAppDef.cardHex);
    root.style.setProperty('--wl-app-subcard', activeAppDef.subCardHex);
    root.style.setProperty('--wl-app-border', activeAppDef.borderHex);
    root.style.setProperty('--wl-app-accent', activeAppDef.accentHex);
    root.style.setProperty('--wl-card-radius', `${activeAppDef.cardRadiusPx}px`);
    root.style.setProperty('--wl-border-width', `${activeAppDef.borderWidthPx}px`);
    root.style.setProperty('--wl-icon-stroke', String(activeAppDef.iconStrokeWidth));

    const activePreset = THEME_PRESETS.find((p) => p.id === themePreset) ?? THEME_PRESETS[0];
    root.setAttribute('data-wl-theme', activePreset.id);
    const useAppBrand = adminAppTheme !== 'midnight-slate' || themePreset === 'teal';
    root.style.setProperty(
      '--color-wl-brand',
      useAppBrand ? activeAppDef.primaryHex : activePreset.primaryHex
    );
    root.style.setProperty(
      '--color-wl-brand-strong',
      useAppBrand ? activeAppDef.strongHex : activePreset.strongHex
    );
    root.style.setProperty(
      '--wl-surface-tint',
      useAppBrand ? activeAppDef.surfaceTintHex : activePreset.surfaceTintHex
    );
    storageSet(THEME_PRESET_KEY, activePreset.id);
  }, [adminAppTheme, themePreset]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setThemePreset = useCallback((preset: ThemePresetId) => {
    setThemePresetState(preset);
  }, []);

  const applyAdminAppTheme = useCallback(
    (themeId: AdminAppThemeId, actorUid = 'admin') => {
      const def = getAdminAppThemeDef(themeId);
      setAdminAppThemeState(def.id);
      setTheme(def.baseMode);
      storageSet(THEME_KEY, def.baseMode);
      updateAdminAppTheme({ themeId: def.id, actorUid });
    },
    []
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        themePreset,
        setThemePreset,
        adminAppTheme,
        applyAdminAppTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
