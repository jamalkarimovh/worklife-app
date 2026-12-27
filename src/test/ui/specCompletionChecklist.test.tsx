import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import request from 'supertest';
import { WebLandingPage } from '../../components/desktop/WebLandingPage.tsx';
import { clearAuditLedger, readAuditEvents, recordAuditEvent, sha256Hex, verifyAuditChain } from '../../core/auditLedger.ts';
import { applySeoMetadataForLocale, I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AdminNationwideAndRoadmapPanel } from '../../modules/admin/AdminNationwideAndRoadmapPanel.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { AuthScreen } from '../../modules/auth/AuthScreen.tsx';
import { PhoneAuthForm } from '../../modules/auth/components/PhoneAuthForm.tsx';
import { AZERBAIJAN_HIGHWAYS } from '../../modules/map/bakuFallbackTileLayer.ts';
import { AccountScreen } from '../../modules/menu/AccountHubScreen.tsx';
import { PaymentsWalletModule } from '../../modules/payments/PaymentsWalletModule.tsx';
import { createApiApp } from '../../../server/app.ts';

function withProviders(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>{ui}</AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

const worklifeRoot = path.resolve(process.cwd());
const repoRoot = path.resolve(worklifeRoot, '..');

describe('WorkLife v49 Spec-Completion Checklist', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearAuditLedger();
  });

  it('provides 4-language dynamic SEO metadata plus static hreflang, robots.txt, and sitemap.xml', () => {
    for (const loc of ['az', 'tr', 'ru', 'en'] as const) {
      applySeoMetadataForLocale(loc);
      expect(document.documentElement.lang).toBe(loc);
      expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBeTruthy();
      expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBeTruthy();
      expect(document.head.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBeTruthy();
    }

    const indexHtml = fs.readFileSync(path.join(worklifeRoot, 'index.html'), 'utf8');
    expect(indexHtml).toContain('hreflang="az"');
    expect(indexHtml).toContain('hreflang="tr"');
    expect(indexHtml).toContain('hreflang="ru"');
    expect(indexHtml).toContain('hreflang="en"');
    expect(indexHtml).toContain('application/ld+json');

    const robots = fs.readFileSync(path.join(worklifeRoot, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain('Sitemap: https://worklife-app.onrender.com/sitemap.xml');

    const sitemap = fs.readFileSync(path.join(worklifeRoot, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('hreflang="az"');
    expect(sitemap).toContain('hreflang="en"');
  });

  it('exposes an active 2026 Tax/DSMF/VÖEN Calculator via AccountHubScreen while keeping receipts locked', () => {
    const Wrapper = () => {
      const [sub, setSub] = React.useState<Parameters<typeof AccountScreen>[0]['subView']>('hub');
      return (
        <AccountScreen
          subView={sub}
          onChangeSubView={setSub}
          activePortal="employer"
          wallet={{ escrowLocked: 0, workerNetBalance: 0, marketPayable: 0, transactions: [] }}
          onChangePortal={vi.fn()}
          onShowToast={vi.fn()}
        />
      );
    };

    render(withProviders(<Wrapper />));

    // Existing guards preserved
    expect(screen.getByTestId('account-menu-receipts')).toBeDisabled();
    expect(screen.queryByTestId('account-menu-personal_messages')).not.toBeInTheDocument();

    // All 5 future locked cards visible & disabled
    for (const id of [
      'account-locked-asan-sima',
      'account-locked-kyc-voen',
      'account-locked-referral',
      'account-locked-b2b-company',
      'account-locked-app-stores',
    ]) {
      const btn = screen.getByTestId(id);
      expect(btn).toBeDisabled();
      expect(btn).toHaveAttribute('data-locked', 'true');
    }

    // Open active 2026 Tax Calculator
    fireEvent.click(screen.getByTestId('account-menu-tax_calculator'));
    expect(screen.getByTestId('tax-calculator-screen')).toBeInTheDocument();

    // VÖEN validation (MMC / Fərdi sahibkar / invalid)
    const voenInput = screen.getByTestId('tax-voen-input');
    fireEvent.change(voenInput, { target: { value: '1400998811' } });
    expect(screen.getByTestId('tax-voen-status')).toHaveTextContent(/MMC/i);
    fireEvent.change(voenInput, { target: { value: '1400998812' } });
    expect(screen.getByTestId('tax-voen-status')).toHaveTextContent(/Fərdi sahibkar/i);
    fireEvent.change(voenInput, { target: { value: '1111111111' } });
    expect(screen.getByTestId('tax-voen-status')).toHaveTextContent(/Yanlış VÖEN/i);

    // Payroll live calculation
    fireEvent.change(screen.getByTestId('tax-gross-input'), { target: { value: '1000' } });
    expect(screen.getByTestId('tax-net-salary')).toHaveTextContent(/₼/);

    // Business tax regimes
    fireEvent.click(screen.getByTestId('tax-tab-business'));
    fireEvent.click(screen.getByTestId('tax-regime-vat_18'));
    expect(screen.getByTestId('tax-business-amount')).toHaveTextContent('180.00 ₼');
    fireEvent.click(screen.getByTestId('tax-regime-simplified_2'));
    expect(screen.getByTestId('tax-business-amount')).toHaveTextContent('20.00 ₼');
    fireEvent.click(screen.getByTestId('tax-regime-horeca_cashless_6'));
    expect(screen.getByTestId('tax-business-amount')).toHaveTextContent('60.00 ₼');
    fireEvent.click(screen.getByTestId('tax-regime-horeca_8'));
    expect(screen.getByTestId('tax-business-amount')).toHaveTextContent('80.00 ₼');
  });

  it('defines nationwide offline highway corridors including Karabakh and Nakhchivan', () => {
    expect(AZERBAIJAN_HIGHWAYS.length).toBeGreaterThanOrEqual(7);
    const names = AZERBAIJAN_HIGHWAYS.map((h) => h.name).join(' ');
    expect(names).toContain('Qarabağ-1');
    expect(names).toContain('Qarabağ-2');
    expect(names).toContain('Naxçıvan');
  });

  it('uses FIPS 180-4 SHA-256 hashes in auditLedger and append-only merge on /api/v1/state', async () => {
    // Official NIST test vector for SHA-256("abc")
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
    const e1 = recordAuditEvent({ actorUid: 'u1', action: 'AUTH_LOGIN', targetId: 't1', summary: 'First' });
    const e2 = recordAuditEvent({ actorUid: 'u1', action: 'JOB_CREATED', targetId: 'j1', summary: 'Second' });
    expect(e1.entryHash).toMatch(/^[0-9a-f]{64}$/);
    expect(e2.prevHash).toBe(e1.entryHash);
    expect(verifyAuditChain(readAuditEvents()).valid).toBe(true);

    const app = createApiApp({ syncStatePersistPath: null });
    await request(app)
      .post('/api/v1/state')
      .send({ keys: { worklife_audit_ledger_v3: { value: JSON.stringify([e1]), updatedAtMs: 1000 } } })
      .expect(200);
    await request(app)
      .post('/api/v1/state')
      .send({ keys: { worklife_audit_ledger_v3: { value: JSON.stringify([e2]), updatedAtMs: 2000 } } })
      .expect(200);
    const stateRes = await request(app).get('/api/v1/state').expect(200);
    const merged = JSON.parse(stateRes.body.keys.worklife_audit_ledger_v3.value) as Array<{ id: string }>;
    expect(merged.map((m) => m.id)).toEqual(expect.arrayContaining([e1.id, e2.id]));
  });

  it('includes SHA-256 verification in build-apk.yml and renders APK SHA-256 + locked stores on Landing', () => {
    const workflow = fs.readFileSync(path.join(repoRoot, '.github', 'workflows', 'build-apk.yml'), 'utf8');
    expect(workflow).toContain('sha256sum');

    render(
      withProviders(
        <WebLandingPage
          onOpenLogin={vi.fn()}
          onOpenRegister={vi.fn()}
        />
      )
    );
    expect(screen.getByTestId('landing-apk-sha256')).toHaveTextContent(
      '5029233091D8B62958C4EFA340CB5AAF455C3FD4B04876A70CB2B5C1A2FB5CD1'
    );
    expect(screen.getByTestId('landing-store-googleplay-locked')).toBeDisabled();
    expect(screen.getByTestId('landing-store-appstore-locked')).toBeDisabled();
    expect(screen.queryByTestId('landing-open-simulator-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('landing-demo-employer')).not.toBeInTheDocument();
  });

  it('renders locked ASAN Login, SİMA İmza, live SMS gateway note, and locked fintech wallet cards', () => {
    render(withProviders(<AuthScreen />));
    expect(screen.getByTestId('auth-asan-login-locked')).toBeDisabled();
    expect(screen.getByTestId('auth-sima-sign-locked')).toBeDisabled();

    render(
      withProviders(
        <PhoneAuthForm
          phonePrefix="+994"
          acceptedRules
          acceptedSecurity
          onError={vi.fn()}
          onSubmitPhone={vi.fn()}
        />
      )
    );
    expect(screen.getByTestId('phone-sms-gateway-locked')).toHaveAttribute('data-locked', 'true');

    render(
      withProviders(
        <PaymentsWalletModule
          wallet={{ escrowLocked: 0, workerNetBalance: 0, marketPayable: 0, transactions: [] }}
          onShowToast={vi.fn()}
        />
      )
    );
    expect(screen.getByTestId('wallet-anipay-escrow-locked')).toBeDisabled();
    expect(screen.getByTestId('wallet-eqaime-ekassa-locked')).toBeDisabled();
  });

  it('renders Admin nationwide 40-city stats with 7 Karabakh cities and 4 locked roadmap cards', () => {
    render(
      <AdminNationwideAndRoadmapPanel
        jobs={[]}
        users={[]}
        marketStores={[]}
        callouts={[]}
      />
    );
    const stats = screen.getByTestId('admin-nationwide-stats');
    expect(stats).toHaveTextContent('40');
    expect(stats).toHaveTextContent('Şuşa');
    expect(stats).toHaveTextContent('Xankəndi');
    expect(stats).toHaveTextContent('Ağdam');
    expect(stats).toHaveTextContent('Füzuli');
    expect(stats).toHaveTextContent('Zəngilan');
    expect(stats).toHaveTextContent('Laçın');
    expect(stats).toHaveTextContent('Kəlbəcər');

    for (const id of [
      'admin-locked-ai-forecast',
      'admin-locked-infra-pentest',
      'admin-locked-saas-whitelabel',
      'admin-locked-microservices',
    ]) {
      expect(screen.getByTestId(id)).toBeDisabled();
    }
  });
});
