import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { CreateJobWizard, EmployerControlSection } from '../../modules/employer/EmployerPanel.tsx';
import { PaymentsWalletModule } from '../../modules/payments/PaymentsWalletModule.tsx';
import { ErrorBoundary } from '../../shared/components/ErrorBoundary.tsx';
import { NetworkStatusBanner } from '../../shared/components/NetworkStatusBanner.tsx';
import {
  approveWorkerForJob,
  createJobListing,
  loadJobs,
  loadWallet,
  reserveJobByWorker,
} from '../../services/worklifeStore.ts';

function ThrowingChild(): never {
  throw new Error('Simulated widget crash');
}

describe('Employer, Wallet, ErrorBoundary & Offline UI tests', () => {
  it('validates CreateJobWizard price >= 10 and wires InProgressJobsModal market toggle', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider instanceId="emp_ui">
            <CreateJobWizard
              currentCoords={{ lat: 40.4093, lng: 49.8671 }}
              defaultProfession="electrician"
              onClose={vi.fn()}
              onConfirmAndPublish={onConfirm}
              onStartBoltMapPick={vi.fn()}
            />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );

    // Single deduplicated current-location button
    expect(screen.getAllByTestId('current-location-btn')).toHaveLength(1);

    const priceInput = screen.getByLabelText(/Təklif olunan qiymət/i);
    await user.clear(priceInput);
    await user.type(priceInput, '5');
    await user.click(screen.getByRole('button', { name: /Təsdiqlə/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/ən azı 10/i);
    expect(onConfirm).not.toHaveBeenCalled();

    await user.clear(priceInput);
    await user.type(priceInput, '75');
    await user.click(screen.getByRole('button', { name: /Təsdiqlə/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    // Now test InProgressJobsModal market toggle wiring
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Test active job',
      exactAddressNote: 'Baku',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 80,
      paymentMethod: 'card',
      urgent: false,
      employerId: 'emp_ui',
      employerName: 'Kamran',
    });
    reserveJobByWorker(job.id, {
      workerId: 'w_1',
      workerName: 'Rəşad',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 10,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-W1',
    });
    approveWorkerForJob(job.id, 'w_1', 'emp_ui');

    const onToggleMarkets = vi.fn();
    render(
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider instanceId="emp_ui2">
            <EmployerControlSection
              myJobs={loadJobs()}
              onCreateNewClick={vi.fn()}
              onCancelJob={vi.fn()}
              onApproveWorker={vi.fn()}
              onRejectWorker={vi.fn()}
              onReopenJob={vi.fn()}
              onToggleShowMarkets={onToggleMarkets}
              onRateWorker={vi.fn()}
              onCreateCrewJob={vi.fn()}
            />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );

    await user.click(screen.getByRole('button', { name: /İcra olunan işlər/i }));
    await user.click(screen.getByRole('button', { name: /Marketləri göstər/i }));
    expect(onToggleMarkets).toHaveBeenCalledWith(job.id, false);
  });

  it('displays marketPayable in PaymentsWalletModule and catches cash top-up error', async () => {
    const user = userEvent.setup();
    const toastSpy = vi.fn();

    render(
      <ThemeProvider>
        <I18nProvider>
          <PaymentsWalletModule
            wallet={{ ...loadWallet(), marketPayable: 45, workerNetBalance: 120 }}
            userIdCode="12345678"
            onShowToast={toastSpy}
          />
        </I18nProvider>
      </ThemeProvider>
    );

    expect(screen.getByText('45 ₼')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Nağd/i }));
    await user.click(screen.getByRole('button', { name: /ID Kod ilə Hesaba Pul Yüklə/i }));
    expect(toastSpy).toHaveBeenCalledWith(expect.stringMatching(/Nağd üsul ilə/i));
  });

  it('renders ErrorBoundary fallback and NetworkStatusBanner when offline', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    render(
      <I18nProvider>
        <NetworkStatusBanner />
        <ErrorBoundary>
          <ThrowingChild />
        </ErrorBoundary>
      </I18nProvider>
    );

    expect(screen.getByRole('status')).toHaveTextContent(/oflayn/i);
    expect(screen.getByRole('alert')).toHaveTextContent('Simulated widget crash');
    consoleSpy.mockRestore();
  });
});
