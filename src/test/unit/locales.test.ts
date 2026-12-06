import { describe, expect, it } from 'vitest';
import { azTranslations } from '../../core/locales/az.ts';
import { enTranslations } from '../../core/locales/en.ts';
import { ruTranslations } from '../../core/locales/ru.ts';

describe('i18n translation parity', () => {
  it('maintains 100% identical keys across az, ru, and en without empty values', () => {
    const azKeys = Object.keys(azTranslations).sort();
    const ruKeys = Object.keys(ruTranslations).sort();
    const enKeys = Object.keys(enTranslations).sort();

    expect(ruKeys).toEqual(azKeys);
    expect(enKeys).toEqual(azKeys);

    for (const k of azKeys) {
      expect(azTranslations[k as keyof typeof azTranslations].trim().length).toBeGreaterThan(0);
      expect(ruTranslations[k as keyof typeof ruTranslations].trim().length).toBeGreaterThan(0);
      expect(enTranslations[k as keyof typeof enTranslations].trim().length).toBeGreaterThan(0);
    }
  });

  it('fixes Turkish signOut string in az.ts and Standart typo in en.ts', () => {
    expect(azTranslations['acc.signOut']).toBe('Hesabdan çıx');
    expect(enTranslations['sub.standart']).toBe('Standard');
  });
});
