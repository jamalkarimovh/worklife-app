import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import {
  AuthProvider,
  DEMO_UNLOCKED_PORTALS,
  DEMO_USER_EMAIL,
  useAuth,
} from '../../modules/auth/AuthContext.tsx';
import { AuthScreen } from '../../modules/auth/AuthScreen.tsx';
import { StandardAuthForm } from '../../modules/auth/components/StandardAuthForm.tsx';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

function AuthAccountProbe() {
  const { account, email } = useAuth();
  if (!account) return <AuthScreen />;
  return (
    <div data-testid="signed-in-probe">
      <span data-testid="probe-email">{email}</span>
      <span data-testid="probe-portals">{(account.ownedPortals ?? []).join(',')}</span>
    </div>
  );
}

describe('WorkLife v46 Auth & Registration Upgrades', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Adds active Marketlər option to registration, keeps Şirkətlər locked, and submits market role', async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    render(
      <Wrapper>
        <StandardAuthForm
          isRegisterMode
          phonePrefix="+994"
          acceptedRules
          acceptedSecurity
          onChangeRules={vi.fn()}
          onChangeSecurity={vi.fn()}
          onOpenRulesModal={vi.fn()}
          onToggleMode={vi.fn()}
          onSubmit={onSubmit}
        />
      </Wrapper>
    );

    const marketCard = screen.getByTestId('register-category-market');
    expect(marketCard).toBeInTheDocument();
    expect(marketCard).toBeEnabled();
    expect(marketCard).toHaveTextContent(/Marketlər/i);

    const companyCard = screen.getByTestId('register-category-company');
    expect(companyCard).toBeDisabled();
    expect(companyCard).toHaveAttribute('data-locked', 'true');
    expect(companyCard).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);

    expect(screen.getByTestId('second-role-market')).toBeInTheDocument();

    fireEvent.click(marketCard);
    expect(marketCard).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(screen.getByLabelText('Ad'), { target: { value: 'Elvin' } });
    fireEvent.change(screen.getByLabelText('Soyad'), { target: { value: 'Məmmədov' } });
    fireEvent.change(screen.getByLabelText('Mobil nömrə'), { target: { value: '5554433' } });
    fireEvent.change(screen.getByLabelText(/Elektron poçt/i), {
      target: { value: 'elvin.market@worklife.az' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Min\. 8 simvol/i), {
      target: { value: 'Pass1234!' },
    });

    fireEvent.submit(screen.getByTestId('register-redesigned-form'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          portal: 'market',
          ownedPortals: ['employer', 'market'],
        })
      );
    });
  });

  it('2. Keeps Demo Sign In active on both Login and Register screens and signs in with unlocked non-company portals', async () => {
    render(
      <Wrapper>
        <AuthAccountProbe />
      </Wrapper>
    );

    // Visible & enabled on Login screen
    expect(screen.getByTestId('auth-demo-login-btn')).toBeEnabled();

    // Switch to Register screen -> still visible & enabled
    fireEvent.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    const registerDemoBtn = screen.getByTestId('auth-demo-login-btn');
    expect(registerDemoBtn).toBeInTheDocument();
    expect(registerDemoBtn).toBeEnabled();

    // Click Demo Sign In from Register screen
    fireEvent.click(registerDemoBtn);
    await waitFor(() => {
      expect(screen.getByTestId('signed-in-probe')).toBeInTheDocument();
    });
    expect(screen.getByTestId('probe-email')).toHaveTextContent(DEMO_USER_EMAIL);
    expect(screen.getByTestId('probe-portals')).toHaveTextContent(
      DEMO_UNLOCKED_PORTALS.join(',')
    );
    expect(screen.getByTestId('probe-portals').textContent).not.toContain('company');
  });

  it('3. Places Rules strictly above Consent checkboxes, and Consent strictly above Complete Account button', () => {
    render(
      <Wrapper>
        <AuthScreen initialRegisterMode />
      </Wrapper>
    );

    const rulesSection = screen.getByTestId('auth-rules-section');
    const consentBox = screen.getByTestId('auth-consent-box');
    const submitBtn = screen.getByTestId('auth-submit-btn');

    expect(
      rulesSection.compareDocumentPosition(consentBox) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      consentBox.compareDocumentPosition(submitBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(submitBtn).toHaveTextContent(/Hesabı tamamla/i);

    fireEvent.click(screen.getByTestId('auth-open-rules-btn'));
    expect(screen.getByRole('dialog')).toHaveTextContent(/WorkLife Qaydaları və Təhlükəsizlik/i);
  });
});
