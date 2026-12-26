import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recordAuditEvent } from '../../core/security.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { AuthProvider, AuthScreen } from '../../modules/auth/AuthModule.tsx';
import { ONLINE_TILE_PROVIDERS } from '../../modules/map/hooks/useLeafletMap.ts';
import { ReceiptsAndInvoicesSection } from '../../modules/menu/ReceiptsAndInvoicesSection.tsx';
import { WorkerReviewsSection } from '../../modules/menu/WorkerReviewsSection.tsx';
import { PaymentsWalletModule } from '../../modules/payments/PaymentsWalletModule.tsx';
import {
  buildBoltDeepLink,
  buildUberUniversalLink,
  getTransitRoutesForDestination,
} from '../../services/mobilityService.ts';
import {
  approveWorkerForJob,
  completeJobWithPin,
  confirmMaterialReceivedByWorker,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadAdminConfig,
  loadWallet,
  loadWorkLifeDocuments,
  rateCompletedJobWorker,
  reserveJobByWorker,
  topUpWalletByIdCode,
} from '../../services/worklifeStore.ts';
import { buildReceiptPdfBlob } from '../../shared/utils/pdfExport.ts';

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId="v17_a11_test">{children}</AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v17 — A11 Full Requirements Verification Suite', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Supports "Düzəliş et" on Employer reviews and hides Audit Journal from non-management users', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Şit yığımı',
      exactAddressNote: 'Bakı, Nərimanov r.',
      exactCoords: { lat: 40.402, lng: 49.87 },
      price: 90,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_a11',
      employerName: 'Kamran',
      countryCode: 'AZ',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_a11',
      workerName: 'Rauf Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 10,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-A11',
    });
    approveWorkerForJob(job.id, 'wrk_a11', 'emp_a11');
    completeJobWithPin(job.id, job.handoverPin, 'wrk_a11');
    rateCompletedJobWorker(job.id, 'emp_a11', 4, 'Yaxşı iş', 'wrk_a11');

    render(
      <Shell>
        <WorkerReviewsSection activePortal="employer" currentUid="emp_a11" />
      </Shell>
    );

    const editBtn = await screen.findByRole('button', { name: /Düzəliş et/i });
    expect(editBtn).toBeInTheDocument();
    await user.click(editBtn);
    expect(screen.getByTestId(`edit-review-form-${job.id}:wrk_a11`)).toBeInTheDocument();

    recordAuditEvent({
      actorUid: 'emp_a11',
      action: 'JOB_CREATED',
      targetId: job.id,
      summary: 'Audit test entry',
    });
    topUpWalletByIdCode({ idCode: '12345678', amount: 10, method: 'm10' });

    const { rerender } = render(
      <Shell>
        <PaymentsWalletModule wallet={loadWallet()} canViewAudit={false} onShowToast={vi.fn()} />
      </Shell>
    );
    expect(screen.queryByText(/WorkLife Audit Jurnalı/i)).not.toBeInTheDocument();

    rerender(
      <Shell>
        <PaymentsWalletModule wallet={loadWallet()} canViewAudit={true} onShowToast={vi.fn()} />
      </Shell>
    );
    expect(screen.getByText(/WorkLife Audit Jurnalı/i)).toBeInTheDocument();
  });

  it('2. Admin & Super Admin panels manage company office info and Aç/Bağla feature toggles', async () => {
    const user = userEvent.setup();
    const toastSpy = vi.fn();

    const { unmount } = render(
      <Shell>
        <AdminDashboardModal
          accountUid="super_1"
          accountType="super_admin"
          onClose={vi.fn()}
          onShowToast={toastSpy}
        />
      </Shell>
    );

    // Office card is removed from Overview and lives inside Sistem -> Ofis & Ayarlar
    expect(screen.queryByTestId('admin-office-address-input')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('admin-tab-system'));
    await user.click(screen.getByTestId('admin-tab-office'));
    await user.type(screen.getByTestId('admin-office-address-input'), 'Bakı, Xətai pr. 14');
    await user.type(screen.getByTestId('admin-office-phone-input'), '+994 12 490 00 00');
    await user.click(screen.getByTestId('admin-save-office-btn'));
    expect(loadAdminConfig().companyOfficeAddress).toBe('Bakı, Xətai pr. 14');

    // Super Admin disables canEditCompanyOffice for regular Admin
    await user.click(screen.getByTestId('admin-tab-super'));
    await user.click(screen.getByTestId('super-admin-toggle-canEditCompanyOffice'));
    expect(loadAdminConfig().adminPermissions.canEditCompanyOffice).toBe(false);
    unmount();

    // Regular Admin now sees office inputs disabled inside Sistem -> Ofis & Ayarlar & no Super Admin tab
    render(
      <Shell>
        <AdminDashboardModal
          accountUid="adm_1"
          accountType="admin"
          onClose={vi.fn()}
          onShowToast={toastSpy}
        />
      </Shell>
    );
    expect(screen.queryByTestId('admin-tab-super')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('admin-tab-system'));
    await user.click(screen.getByTestId('admin-tab-office'));
    expect(screen.getByTestId('admin-office-address-input')).toBeDisabled();
  });

  it('3. Uses Google Maps tile provider and generates accurate Bolt, Uber, and Metro routes', () => {
    expect(ONLINE_TILE_PROVIDERS[0].id).toBe('google-maps');
    const origin = { lat: 40.3797, lng: 49.8485 };
    const dest = { lat: 40.4029, lng: 49.8706 };
    const boltUrl = buildBoltDeepLink(origin, dest, 'Nərimanov r., Təbriz küç. 68');
    const uberUrl = buildUberUniversalLink(origin, dest, 'Nərimanov r., Təbriz küç. 68');

    expect(boltUrl).toContain('dropoff_address=');
    expect(uberUrl).toContain('dropoff[formatted_address]=');

    const routes = getTransitRoutesForDestination(101, 3.2, 'az', 'AZ', origin, dest);
    expect(routes[0].corridor).toContain('28 May');
    expect(routes[0].corridor).toContain('Nəriman Nərimanov');
  });

  it('4. Creates Courier waybill, Worker quantity waybill, and Employer final receipt with PDF export', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Kombi qoşulması',
      exactAddressNote: 'Bakı, Yasamal r.',
      exactCoords: { lat: 40.388, lng: 49.803 },
      price: 120,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_doc_1',
      employerName: 'Elçin',
      countryCode: 'AZ',
    });

    const orders = createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: 'mkt_santex_2',
      storeName: 'AquaMaster Santexnika',
      workerName: 'Orxan Usta',
      workerPhone: '+994501112233',
      workerProfession: 'plumber',
      employerName: 'Elçin',
      jobAddress: 'Bakı, Yasamal r.',
      itemsSummary: '3x PPR boru, 2x kran',
      totalAmount: 45,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_doc_1',
    });

    dispatchMaterialOrderToCourier(orders[0].id, 'Kuryer Murad', 'WL-QR-991');
    confirmMaterialReceivedByWorker(orders[0].id, 'wrk_doc_1');
    completeJobWithPin(job.id, job.handoverPin, 'wrk_doc_1');

    const docs = loadWorkLifeDocuments();
    const courierDoc = docs.find((d) => d.kind === 'courier_handover_waybill');
    const workerDoc = docs.find((d) => d.kind === 'worker_material_waybill');
    const employerDoc = docs.find((d) => d.kind === 'employer_payment_receipt');

    expect(courierDoc).toBeDefined();
    expect(workerDoc).toBeDefined();
    expect(employerDoc?.materialCostAzn).toBe(45);
    expect(employerDoc?.totalExpenseAzn).toBe(165);

    const pdfBlob = buildReceiptPdfBlob(employerDoc!);
    expect(pdfBlob.type).toBe('application/pdf');
    expect(pdfBlob.size).toBeGreaterThan(100);

    render(
      <Shell>
        <ReceiptsAndInvoicesSection activePortal="employer" userUid="emp_doc_1" />
      </Shell>
    );

    await user.click(screen.getByTestId(`receipt-toggle-${employerDoc!.id}`));
    expect(screen.getByTestId(`receipt-download-pdf-${employerDoc!.id}`)).toHaveTextContent(
      'PDF olaraq yüklə'
    );
    expect(screen.getByTestId(`receipt-send-pdf-${employerDoc!.id}`)).toHaveTextContent(
      'PDF olaraq göndər'
    );
  });

  it('5. Shows Register-only role picker, individual & company subcategories, Biometric & no Gmail on Login', async () => {
    const user = userEvent.setup();
    render(
      <Shell>
        <AuthScreen />
      </Shell>
    );

    expect(screen.queryByTestId('auth-platform-picker')).not.toBeInTheDocument();
    expect(screen.queryByTestId('auth-continue-gmail-btn')).not.toBeInTheDocument();
    expect(screen.getByTestId('auth-biometric-login-btn')).toBeInTheDocument();
    expect(screen.getByTestId('auth-forgot-password-btn')).toBeInTheDocument();

    // Opening Register shows role selection (İşsahibi auto-selected + max 1 second role)
    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    await user.click(screen.getByTestId('register-category-worker'));
    await waitFor(() => {
      expect(screen.getByTestId('individual-role-limit-box')).toBeInTheDocument();
    });
    expect(screen.queryByLabelText(/FİN/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Şəxsi VÖEN/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('WhatsApp nömrəsi')).toBeInTheDocument();
    expect(screen.getByLabelText('WhatsApp Business nömrəsi')).toBeInTheDocument();
    expect(screen.getByLabelText('Doğum tarixi')).toBeInTheDocument();
    expect(screen.getByLabelText('Cinsiyyət')).toBeInTheDocument();
    expect(screen.getByTestId('auth-send-otp-btn')).toBeInTheDocument();

    // Şirkətlər / Satış nöqtələri is locked for all users with "Gələcəkdə mümkün olacaq"
    const companyCard = screen.getByTestId('register-category-company');
    expect(companyCard).toBeDisabled();
    expect(companyCard).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(screen.queryByTestId('company-subcategory-picker')).not.toBeInTheDocument();
    expect(screen.queryByTestId('company-voen')).not.toBeInTheDocument();
    expect(screen.queryByTestId('market-parent-voen')).not.toBeInTheDocument();
  });
});
