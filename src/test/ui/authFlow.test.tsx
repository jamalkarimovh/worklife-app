import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider, AuthScreen, useAuth } from '../../modules/auth/AuthModule.tsx';

function AuthTestHarness() {
  const { account, contactPhone, signOut } = useAuth();
  if (!account) return <AuthScreen />;
  return (
    <div>
      <p data-testid="signed-in-name">{account.displayName}</p>
      <p data-testid="signed-in-phone">{contactPhone}</p>
      <p data-testid="signed-in-id">{account.userIdCode}</p>
      <button type="button" onClick={signOut}>
        SignOut
      </button>
    </div>
  );
}

function renderAuth() {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId="test_ui">
          <AuthTestHarness />
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('AuthScreen UI flows', () => {
  it('validates registration password, rejects wrong password on login, and clears PII on signOut', async () => {
    const user = userEvent.setup();
    renderAuth();

    // Switch to Register mode
    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    await user.type(screen.getByLabelText('Ad'), 'Aysel');
    await user.type(screen.getByLabelText('Soyad'), 'Quliyeva');
    await user.type(screen.getByLabelText('Mobil nömrə'), '555 11 22');
    await user.type(screen.getByLabelText('Elektron poçt'), 'aysel@worklife.az');
    await user.type(screen.getByLabelText('Parol'), 'Test1234!');

    // Submitting without accepting rules shows consent error inline
    await user.click(screen.getByRole('button', { name: 'Hesabı tamamla' }));
    expect(screen.getByTestId('field-error-consent')).toHaveTextContent(/qaydalarını qəbul edin/i);

    // Accept both rules & complete registration
    await user.click(screen.getByLabelText(/İş prinsipi və istifadəçi qaydaları/i));
    await user.click(screen.getByLabelText(/Təhlükəsizlik qaydaları/i));
    await user.click(screen.getByRole('button', { name: 'Hesabı tamamla' }));

    await waitFor(() => {
      expect(screen.getByTestId('signed-in-name')).toHaveTextContent('Aysel Quliyeva');
    });
    expect(screen.getByTestId('signed-in-id').textContent).toMatch(/^\d{8}$/);

    // Sign out clears account and returns to login screen
    await user.click(screen.getByRole('button', { name: 'SignOut' }));
    expect(screen.getByRole('button', { name: 'Daxil ol' })).toBeInTheDocument();

    // Attempt login with wrong password (Item #5: rules/consent are only in Register, not Login)
    expect(screen.queryByTestId('auth-consent-box')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Elektron poçt'), 'aysel@worklife.az');
    await user.type(screen.getByLabelText('Parol'), 'WrongPass1!');
    await user.click(screen.getByRole('button', { name: 'Daxil ol' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/yanlışdır/i);
    });
  });

  it('hides role buttons on Login (only in Register), removes Gmail, supports biometric login, and switches language', async () => {
    const user = userEvent.setup();
    renderAuth();

    // Role buttons are NOT on Login screen; Gmail button is removed (A11 #47)
    expect(screen.queryByTestId('auth-platform-picker')).not.toBeInTheDocument();
    expect(screen.queryByTestId('register-category-worker')).not.toBeInTheDocument();
    expect(screen.queryByTestId('auth-continue-gmail-btn')).not.toBeInTheDocument();
    expect(screen.getByTestId('auth-biometric-login-btn')).toBeInTheDocument();
    expect(screen.getByTestId('auth-continue-phone-btn')).toBeInTheDocument();

    // Switching to Register shows role selection cards
    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    expect(screen.getByTestId('register-category-employer')).toBeInTheDocument();
    expect(screen.getByTestId('register-category-worker')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Giriş səhifəsinə qayıt' }));

    // Switch language to EN
    await user.click(screen.getByRole('button', { name: 'Proqramın Dili' }));
    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('heading', { name: 'Sign in to WorkLife' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Quick Demo Sign-In' })).not.toBeInTheDocument();
    expect(screen.getByTestId('auth-biometric-login-btn')).toHaveTextContent('Sign in with Fingerprint');
  });

  it('uses X-masked phone placeholders, operator selects, and removes FİN/personal VÖEN across auth screens', async () => {
    const user = userEvent.setup();
    renderAuth();

    // 1. Phone OTP login form
    await user.click(screen.getByTestId('auth-continue-phone-btn'));
    const phoneOtpInput = screen.getByLabelText(/Mobil nömrə/i);
    expect(phoneOtpInput).toHaveAttribute('placeholder', 'XXX XX XX');
    expect(screen.queryByPlaceholderText(/555\s*12\s*34/i)).not.toBeInTheDocument();

    // 2. Standard registration phone, WhatsApp, and WhatsApp Business fields + FİN/VÖEN removed
    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    expect(screen.getByTestId('auth-reg-phone-operator')).toBeInTheDocument();
    expect(screen.getByTestId('auth-whatsapp-operator')).toBeInTheDocument();
    expect(screen.getByTestId('auth-whatsapp-business-operator')).toBeInTheDocument();
    expect(screen.getByLabelText('Mobil nömrə')).toHaveAttribute('placeholder', 'XXX XX XX');
    expect(screen.getByLabelText('WhatsApp nömrəsi')).toHaveAttribute('placeholder', 'XXX XX XX');
    expect(screen.getByLabelText('WhatsApp Business nömrəsi')).toHaveAttribute(
      'placeholder',
      'XXX XX XX'
    );
    expect(screen.queryByLabelText(/FİN/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Şəxsi VÖEN/i)).not.toBeInTheDocument();

    // 3. Forgot-password reset uses Elektron poçt + operator selector + XXX XX XX + password checklist
    await user.click(screen.getByRole('button', { name: 'Giriş səhifəsinə qayıt' }));
    await user.click(screen.getByTestId('auth-forgot-password-btn'));
    expect(screen.getByTestId('reset-identifier-input')).toHaveAttribute(
      'placeholder',
      'ad@mail.com'
    );
    expect(screen.getByTestId('reset-phone-operator')).toBeInTheDocument();
    expect(screen.getByTestId('reset-phone-input')).toHaveAttribute('placeholder', 'XXX XX XX');
    expect(screen.getByTestId('reset-password-rules')).toBeInTheDocument();
  });

  it('shows inline field errors (never top summary), caps 7 digits, enforces strong password, and blocks duplicate WhatsApp numbers', async () => {
    const user = userEvent.setup();
    renderAuth();

    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    await user.click(screen.getByRole('button', { name: 'Hesabı tamamla' }));

    // Empty fields trigger per-field inline errors directly under each input
    expect(screen.getByTestId('field-error-firstName')).toBeInTheDocument();
    expect(screen.getByTestId('field-error-lastName')).toBeInTheDocument();
    expect(screen.getByTestId('field-error-phone')).toBeInTheDocument();
    expect(screen.getByTestId('field-error-identifier')).toBeInTheDocument();
    expect(screen.getByTestId('field-error-password')).toBeInTheDocument();
    expect(screen.getByTestId('field-error-consent')).toBeInTheDocument();

    // Typing more than 7 digits strictly caps at 7 formatted digits (XXX XX XX)
    const regPhone = screen.getByLabelText('Mobil nömrə');
    const regWa = screen.getByLabelText('WhatsApp nömrəsi');
    const regWaBiz = screen.getByLabelText('WhatsApp Business nömrəsi');
    await user.type(regPhone, '4123456789');
    await user.type(regWa, '7654321999');
    await user.type(regWaBiz, '9988776555');
    expect(regPhone).toHaveValue('412 34 56');
    expect(regWa).toHaveValue('765 43 21');
    expect(regWaBiz).toHaveValue('998 87 76');

    // Fill user 1 with strong password and register
    await user.type(screen.getByLabelText('Ad'), 'Elçin');
    await user.type(screen.getByLabelText('Soyad'), 'Əliyev');
    await user.type(screen.getByLabelText('Elektron poçt'), 'elcin@worklife.az');
    await user.type(screen.getByLabelText('Parol'), 'Guclu123!');
    await user.click(screen.getByLabelText(/İş prinsipi və istifadəçi qaydaları/i));
    await user.click(screen.getByLabelText(/Təhlükəsizlik qaydaları/i));
    await user.click(screen.getByRole('button', { name: 'Hesabı tamamla' }));

    await waitFor(() => {
      expect(screen.getByTestId('signed-in-name')).toHaveTextContent('Elçin Əliyev');
    });

    // Sign out and try registering user 2 with the same WhatsApp number -> blocked inline on WhatsApp!
    await user.click(screen.getByRole('button', { name: 'SignOut' }));
    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    await user.type(screen.getByLabelText('Ad'), 'Murad');
    await user.type(screen.getByLabelText('Soyad'), 'Həsənov');
    await user.type(screen.getByLabelText('Mobil nömrə'), '5011223');
    await user.type(screen.getByLabelText('WhatsApp nömrəsi'), '7654321');
    await user.type(screen.getByLabelText('Elektron poçt'), 'murad@worklife.az');
    await user.type(screen.getByLabelText('Parol'), 'Guclu123!');
    await user.click(screen.getByLabelText(/İş prinsipi və istifadəçi qaydaları/i));
    await user.click(screen.getByLabelText(/Təhlükəsizlik qaydaları/i));
    await user.click(screen.getByRole('button', { name: 'Hesabı tamamla' }));

    await waitFor(() => {
      expect(screen.getByTestId('field-error-whatsapp')).toHaveTextContent(/artıq başqa hesabda/i);
    });
  });
});
