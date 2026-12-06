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
    await user.type(screen.getByLabelText('Ad və Soyad'), 'Aysel Quliyeva');
    await user.type(screen.getByLabelText('Mobil nömrə'), '555 11 22');
    await user.type(screen.getByLabelText('Loqin və ya e-poçt'), 'aysel@worklife.az');
    await user.type(screen.getByLabelText('Parol'), 'Test1234');

    // Submitting without accepting rules shows consent error
    await user.click(screen.getByRole('button', { name: 'Hesabı tamamla' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/qaydalarını qəbul edin/i);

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

    // Attempt login with wrong password
    await user.type(screen.getByLabelText('Loqin və ya e-poçt'), 'aysel@worklife.az');
    await user.type(screen.getByLabelText('Parol'), 'WrongPass');
    await user.click(screen.getByLabelText(/İş prinsipi və istifadəçi qaydaları/i));
    await user.click(screen.getByLabelText(/Təhlükəsizlik qaydaları/i));
    await user.click(screen.getByRole('button', { name: 'Daxil ol' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/yanlışdır/i);
    });
  });

  it('supports quick demo sign-in and language switching', async () => {
    const user = userEvent.setup();
    renderAuth();

    // Switch language to EN
    await user.click(screen.getByRole('button', { name: 'Proqramın Dili' }));
    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('heading', { name: 'Sign in to WorkLife' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quick Demo Sign-In' }));
    await waitFor(() => {
      expect(screen.getByTestId('signed-in-name')).toHaveTextContent('Elvin Məmmədov');
    });
  });
});
