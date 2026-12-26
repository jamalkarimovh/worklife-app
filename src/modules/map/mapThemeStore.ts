import { storageGetString, storageSet } from '../../core/storage.ts';

export type MapThemeId =
  | 'obsidian-gold'
  | 'midnight-slate'
  | 'warm-sand'
  | 'emerald-nordic';

export interface MapThemeDefinition {
  id: MapThemeId;
  names: {
    az: string;
    tr: string;
    ru: string;
    en: string;
  };
  taglineAz: string;
  bgHex: string;
  roadHex: string;
  accentHex: string;
  isDark: boolean;
}

export const MAP_THEME_STORAGE_KEY = 'worklife_map_theme_v1';

export const MAP_THEMES: MapThemeDefinition[] = [
  {
    id: 'obsidian-gold',
    names: {
      az: 'Obsidian Gold',
      tr: 'Obsidian Gold',
      ru: 'Обсидиан Золото',
      en: 'Obsidian Gold',
    },
    taglineAz: 'Qara-qızılı yüksək kontrastlı gecə xəritəsi',
    bgHex: '#111113',
    roadHex: '#3F3F46',
    accentHex: '#F59E0B',
    isDark: true,
  },
  {
    id: 'warm-sand',
    names: {
      az: 'İlıq Gündüz',
      tr: 'Ilık Gündüz',
      ru: 'Тёплый день',
      en: 'Warm Daylight',
    },
    taglineAz: 'Göz qamaşdırmayan krem-gündüz küçə xəritəsi',
    bgHex: '#EFEAE0',
    roadHex: '#D5CBB8',
    accentHex: '#B45309',
    isDark: false,
  },
  {
    id: 'midnight-slate',
    names: {
      az: 'Gecə Göyü',
      tr: 'Gece Mavisi',
      ru: 'Ночной синий',
      en: 'Midnight Slate',
    },
    taglineAz: 'Sakit dərin göy-boz gecə naviqasiya rejimi',
    bgHex: '#0B1220',
    roadHex: '#2B3B59',
    accentHex: '#38BDF8',
    isDark: true,
  },
  {
    id: 'emerald-nordic',
    names: {
      az: 'Zümrüd Sakit',
      tr: 'Zümrüt Sakin',
      ru: 'Изумрудный',
      en: 'Emerald Nordic',
    },
    taglineAz: 'Dərin meşə-yaşıl mat naviqasiya görünüşü',
    bgHex: '#091715',
    roadHex: '#204942',
    accentHex: '#10B981',
    isDark: true,
  },
];

const listeners = new Set<() => void>();

export function normalizeMapThemeId(raw: string | null | undefined): MapThemeId {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'warm-sand' || v === 'daylight') return 'warm-sand';
  if (v === 'midnight-slate') return 'midnight-slate';
  if (v === 'emerald-nordic') return 'emerald-nordic';
  return 'obsidian-gold';
}

export function loadMapTheme(): MapThemeId {
  const raw = storageGetString(MAP_THEME_STORAGE_KEY);
  return normalizeMapThemeId(raw);
}

export function saveMapTheme(theme: MapThemeId): MapThemeId {
  const normalized = normalizeMapThemeId(theme);
  storageSet(MAP_THEME_STORAGE_KEY, normalized);
  listeners.forEach((fn) => fn());
  return normalized;
}

export function getNextMapTheme(current: MapThemeId): MapThemeId {
  const idx = MAP_THEMES.findIndex((t) => t.id === current);
  const next = MAP_THEMES[(idx + 1) % MAP_THEMES.length];
  return next?.id ?? 'obsidian-gold';
}

export function subscribeMapTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
