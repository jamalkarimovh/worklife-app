import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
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

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = storageGetString(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  });

  const [themePreset, setThemePresetState] = useState<ThemePresetId>(() => {
    const saved = storageGetString(THEME_PRESET_KEY);
    return isValidThemePreset(saved) ? saved : 'teal';
  });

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
    const activePreset = THEME_PRESETS.find((p) => p.id === themePreset) ?? THEME_PRESETS[0];
    root.setAttribute('data-wl-theme', activePreset.id);
    root.style.setProperty('--color-wl-brand', activePreset.primaryHex);
    root.style.setProperty('--color-wl-brand-strong', activePreset.strongHex);
    root.style.setProperty('--wl-surface-tint', activePreset.surfaceTintHex);
    storageSet(THEME_PRESET_KEY, activePreset.id);
  }, [themePreset]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setThemePreset = (preset: ThemePresetId) => setThemePresetState(preset);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, themePreset, setThemePreset }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
