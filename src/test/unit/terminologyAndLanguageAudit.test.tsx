import fs from 'node:fs';
import path from 'node:path';
import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LanguageCode } from '../../core/countryConfig.ts';
import { azTranslations } from '../../core/locales/az.ts';
import { enTranslations } from '../../core/locales/en.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ruTranslations } from '../../core/locales/ru.ts';
import { trTranslations } from '../../core/locales/tr.ts';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { AuthScreen } from '../../modules/auth/AuthScreen.tsx';
import { RulesTermsModal } from '../../modules/auth/components/RulesTermsModal.tsx';
import { CompanyMapView } from '../../modules/map/components/CompanyMapView.tsx';
import { PersonalMessagesScreen } from '../../modules/menu/account/PersonalMessagesScreen.tsx';
import { PrivacyScreen } from '../../modules/menu/account/PrivacyScreen.tsx';
import { SettingsScreen } from '../../modules/menu/account/SettingsScreen.tsx';
import { SupportScreen } from '../../modules/menu/account/SupportScreen.tsx';
import { HomeModule } from '../../modules/portals/HomeModule.tsx';

function collectCodeFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectCodeFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function TestShell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>{children}</AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('Terminology ("İşverən -> İşsahibi") and 4-Language Purity Audit', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('guarantees zero remaining "işverən", "iş verən", or "işəgötürən" across src/ and index.html', () => {
    const projectRoot = process.cwd();
    const files = [
      ...collectCodeFiles(path.join(projectRoot, 'src')),
      path.join(projectRoot, 'index.html'),
    ].filter((f) => !f.endsWith('terminologyAndLanguageAudit.test.tsx'));

    const forbidden = /(işverən|iş\s+verən|işəgötürən)/gi;
    const hits: string[] = [];

    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      const matches = text.match(forbidden);
      if (matches && matches.length > 0) {
        hits.push(`${path.relative(projectRoot, file)}: ${matches.join(', ')}`);
      }
    }

    expect(hits).toEqual([]);
    expect(azTranslations['portal.employer.title']).toBe('İşsahibi');
    expect(azTranslations['app.tagline']).toContain('İşsahibi');
  });

  it('maintains 100% key parity and script purity (no ə/Ə in TR/RU/EN, no Cyrillic in AZ/TR/EN)', () => {
    const azKeys = Object.keys(azTranslations).sort();
    expect(Object.keys(trTranslations).sort()).toEqual(azKeys);
    expect(Object.keys(ruTranslations).sort()).toEqual(azKeys);
    expect(Object.keys(enTranslations).sort()).toEqual(azKeys);

    for (const k of azKeys) {
      const trVal = trTranslations[k as keyof typeof trTranslations];
      const ruVal = ruTranslations[k as keyof typeof ruTranslations];
      const enVal = enTranslations[k as keyof typeof enTranslations];
      const azVal = azTranslations[k as keyof typeof azTranslations];

      expect(trVal).not.toMatch(/[əƏ]/);
      expect(ruVal).not.toMatch(/[əƏ]/);
      expect(enVal).not.toMatch(/[əƏ]/);

      expect(azVal).not.toMatch(/[\u0400-\u04FF]/);
      expect(trVal).not.toMatch(/[\u0400-\u04FF]/);
      expect(enVal).not.toMatch(/[\u0400-\u04FF]/);
    }
  });

  it.each<LanguageCode>(['tr', 'ru', 'en'])(
    'renders primary UI screens cleanly in "%s" with zero leaked Azerbaijani "ə/Ə" characters',
    (lang) => {
      localStorage.setItem('worklife_locale_v1', lang);
      localStorage.setItem(
        'worklife_public_account_main_v3',
        JSON.stringify({
          uid: 'audit_user_1',
          displayName: 'Test User',
          userIdCode: '99887766',
          primaryPortal: 'worker',
          ownedPortals: ['worker', 'employer'],
          rating: 5,
          completedJobs: 4,
          subscriptionTier: 'pro',
          createdAtIso: '2026-12-01T00:00:00.000Z',
        })
      );

      const { unmount } = render(
        <TestShell>
          <AuthScreen />
          <RulesTermsModal
            acceptedRules
            acceptedSecurity
            onChangeRules={vi.fn()}
            onChangeSecurity={vi.fn()}
            onClose={vi.fn()}
          />
          <HomeModule activePortal="worker" onSelectPortal={vi.fn()} onOpenMarkets={vi.fn()} />
          <SettingsScreen onBack={vi.fn()} onShowToast={vi.fn()} />
          <SupportScreen onBack={vi.fn()} onShowToast={vi.fn()} />
          <PersonalMessagesScreen onBack={vi.fn()} onShowToast={vi.fn()} />
          <PrivacyScreen onBack={vi.fn()} onShowToast={vi.fn()} />
          <CompanyMapView />
        </TestShell>
      );

      const bodyText = document.body.textContent ?? '';
      // Remove language switcher's proper native label "Azərbaycan" before scanning leaked AZ text
      const withoutLangName = bodyText.replace(/Azərbaycan/g, '');
      expect(withoutLangName).not.toMatch(/[əƏ]/);
      unmount();
    }
  );
});
