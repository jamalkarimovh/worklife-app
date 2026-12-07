import { describe, expect, it } from 'vitest';
import { azTranslations } from '../../core/locales/az.ts';
import { enTranslations } from '../../core/locales/en.ts';
import { detectSystemLanguage } from '../../core/locales/i18n.tsx';
import { ruTranslations } from '../../core/locales/ru.ts';
import { trTranslations } from '../../core/locales/tr.ts';

describe('i18n translation parity', () => {
  it('maintains 100% identical keys across az, tr, ru, and en without empty values', () => {
    const azKeys = Object.keys(azTranslations).sort();
    const trKeys = Object.keys(trTranslations).sort();
    const ruKeys = Object.keys(ruTranslations).sort();
    const enKeys = Object.keys(enTranslations).sort();

    expect(trKeys).toEqual(azKeys);
    expect(ruKeys).toEqual(azKeys);
    expect(enKeys).toEqual(azKeys);

    for (const k of azKeys) {
      expect(azTranslations[k as keyof typeof azTranslations].trim().length).toBeGreaterThan(0);
      expect(trTranslations[k as keyof typeof trTranslations].trim().length).toBeGreaterThan(0);
      expect(ruTranslations[k as keyof typeof ruTranslations].trim().length).toBeGreaterThan(0);
      expect(enTranslations[k as keyof typeof enTranslations].trim().length).toBeGreaterThan(0);
    }
  });

  it('fixes Turkish signOut string in az.ts, Standart typo in en.ts, and detects system locale', () => {
    expect(azTranslations['acc.signOut']).toBe('Hesabdan çıx');
    expect(enTranslations['sub.standart']).toBe('Standard');
    expect(detectSystemLanguage(['tr-TR', 'en-US'])).toBe('tr');
    expect(detectSystemLanguage(['ru-RU'])).toBe('ru');
    expect(detectSystemLanguage(['en-GB'])).toBe('en');
    expect(detectSystemLanguage(['fr-FR'])).toBe('az');
  });
});
