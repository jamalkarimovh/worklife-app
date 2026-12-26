import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readAuditEvents } from '../../core/auditLedger.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { CompanyB2BModule } from '../../modules/company/CompanyB2BModule.tsx';
import { PrivacyScreen } from '../../modules/menu/account/PrivacyScreen.tsx';
import { PaymentsWalletModule } from '../../modules/payments/PaymentsWalletModule.tsx';
import { PROFESSIONS_LIST, ProfessionsModule } from '../../modules/professions/ProfessionsModule.tsx';
import { JobChatModal } from '../../shared/components/JobChatModal.tsx';

function withProviders(node: React.ReactNode) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId="test_ui" defaultPresetPortal="company" allowMultiPortalDemo>
          {node}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('Company B2B, 18 Professions, 9 AZ Rails, Chat & Google Play Compliance UI', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders 18 professions and filters by search query and sector', () => {
    const onSelect = vi.fn();
    const onProceed = vi.fn();
    expect(PROFESSIONS_LIST).toHaveLength(18);

    render(
      withProviders(
        <ProfessionsModule
          selectedProfession="all"
          openCountsByProfession={{ construction: 3 }}
          onSelectProfession={onSelect}
          onProceedToMap={onProceed}
        />
      )
    );

    expect(screen.getByText(/Tikinti və Təmir/)).toBeInTheDocument();
    expect(screen.getByText(/Mühasibatlıq və Hüquq/)).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Axtar...');
    fireEvent.change(searchInput, { target: { value: 'CCTV' } });
    expect(screen.getByText(/Kamera və Mühafizə/)).toBeInTheDocument();
    expect(screen.queryByText(/^Elektrik$/)).not.toBeInTheDocument();
  });

  it('registers B2B company with VÖEN and switches across Vacancies, Documents & BigEye tabs', () => {
    const toast = vi.fn();
    render(withProviders(<CompanyB2BModule onShowToast={toast} />));

    fireEvent.change(screen.getByPlaceholderText(/Şirkət adı/), {
      target: { value: 'Bakı Texno MMC' },
    });
    fireEvent.change(screen.getByPlaceholderText(/10 rəqəmli VÖEN/), {
      target: { value: '1400998811' },
    });
    fireEvent.click(screen.getByTestId('register-company-btn'));
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('Bakı Texno MMC'));

    fireEvent.click(screen.getByRole('tab', { name: 'BigEye / AI' }));
    expect(screen.getByText(/BigEye Bağlantı Müqaviləsi/)).toBeInTheDocument();
    expect(screen.getByText('director')).toBeInTheDocument();
    expect(screen.getByText('accounting')).toBeInTheDocument();
  });

  it('locks payment methods & receipts with Gələcəkdə mümkün olacaq and removes demo balances and tax calculator', () => {
    render(
      withProviders(
        <PaymentsWalletModule
          wallet={{ escrowLocked: 150, workerNetBalance: 320, marketPayable: 45, transactions: [] }}
          onShowToast={vi.fn()}
        />
      )
    );
    expect(screen.getByTestId('wallet-payment-methods-locked')).toBeDisabled();
    expect(screen.getByTestId('wallet-payment-methods-locked')).toHaveTextContent(
      /Gələcəkdə mümkün olacaq/i
    );
    expect(screen.getByTestId('wallet-receipts-locked')).toBeDisabled();
    expect(screen.getByTestId('wallet-receipts-locked')).toHaveTextContent(
      /Gələcəkdə mümkün olacaq/i
    );
    expect(screen.queryByText(/2026 AZ Vergi və Əməkhaqqı Kalkulyatoru/)).not.toBeInTheDocument();
    expect(screen.queryByText('150 ₼')).not.toBeInTheDocument();
    expect(screen.queryByText('320 ₼')).not.toBeInTheDocument();
    expect(screen.queryByText('45 ₼')).not.toBeInTheDocument();
  });

  it('renders Play Store Data Safety disclosures and deletes account via 2-step confirmation', () => {
    const toast = vi.fn();
    render(withProviders(<PrivacyScreen onBack={vi.fn()} onShowToast={toast} />));

    expect(screen.getByText(/Google Play Məlumat Təhlükəsizliyi/)).toBeInTheDocument();
    expect(screen.getByText(/\/account-deletion/)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('delete-account-trigger-btn'));
    fireEvent.click(screen.getByTestId('confirm-delete-account-btn'));

    expect(toast).toHaveBeenCalledWith('Hesab və şəxsi məlumatlar silindi');
    expect(readAuditEvents().some((e) => e.action === 'ACCOUNT_DELETED')).toBe(true);
  });

  it('sends and displays real-time messages in JobChatModal', () => {
    render(
      withProviders(
        <JobChatModal
          threadId="job_chat_ui_1"
          title="#106"
          senderId="usr_emp_1"
          senderName="Elvin"
          senderRole="employer"
          onClose={vi.fn()}
        />
      )
    );

    const input = screen.getByPlaceholderText('Mesaj yazın...');
    fireEvent.change(input, { target: { value: 'Materiallar artıq yoldadır' } });
    fireEvent.click(screen.getByTestId('job-chat-send-btn'));
    expect(screen.getByText('Materiallar artıq yoldadır')).toBeInTheDocument();
  });
});
