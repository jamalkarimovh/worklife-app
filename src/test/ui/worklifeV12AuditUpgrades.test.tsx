import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeQrMatrix } from '../../components/ui/qrEncoder.ts';
import { QrCodeSvg } from '../../components/ui/QrTools.tsx';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { PrivacyScreen } from '../../modules/menu/account/PrivacyScreen.tsx';
import {
  NotificationsModule,
  loadDismissedNotificationIds,
} from '../../modules/notifications/NotificationsModule.tsx';
import { PaymentsWalletModule } from '../../modules/payments/PaymentsWalletModule.tsx';
import {
  approveWorkerForJob,
  completeJobWithPin,
  createCustomMarketStore,
  createJobListing,
  deletePersonalDirectMessage,
  editPersonalDirectMessage,
  loadAllMarketStores,
  loadJobs,
  loadPersonalMessageThreads,
  loadWallet,
  markPersonalThreadRead,
  rateCompletedJobEmployer,
  reserveJobByWorker,
  searchWorkLifeUsers,
  sendPersonalDirectMessage,
  topUpWalletByIdCode,
  updateJobListing,
} from '../../services/worklifeStore.ts';

function TestShell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>{children}</AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v12 Audit Upgrades Suite (QR ISO, Custom Stores, Job Edit, Mutual Rating, Chat Search/Edit/Delete, Privacy Docs, Notif Dismiss & Wallet Receipts)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. encodes a real ISO/IEC 18004 QR matrix with 3 finder patterns and renders QrCodeSvg', () => {
    const res = encodeQrMatrix('WL-COURIER-90AB123');
    const { size, modules } = res;
    expect(size).toBeGreaterThanOrEqual(21);
    expect((size - 21) % 4).toBe(0);
    // Top-left finder pattern outer dark border & center 3x3 dark block
    expect(modules[0][0]).toBe(true);
    expect(modules[3][3]).toBe(true);
    expect(modules[1][1]).toBe(false);
    // Top-right & bottom-left finder centers
    expect(modules[3][size - 4]).toBe(true);
    expect(modules[size - 4][3]).toBe(true);

    const { container } = render(<QrCodeSvg value="WL-COURIER-90AB123" size={140} />);
    const svg = container.querySelector('svg[data-testid="qr-code-svg"]');
    expect(svg).toBeTruthy();
    expect(container.querySelectorAll('rect').length).toBeGreaterThan(40);
  });

  it('2. creates a custom user Market store and exposes it through loadAllMarketStores()', () => {
    const beforeCount = loadAllMarketStores().length;
    const created = createCustomMarketStore({
      ownerUid: 'usr_market_owner_1',
      name: 'Abşeron Elektrik Market',
      specialtyAz: 'Elektrik və Kabel',
      address: 'Xırdalan, H.Əliyev pr. 45',
      coords: { lat: 40.448, lng: 49.756 },
      phone: '+994501234567',
      deliveryMinutes: 25,
    });
    expect(created.id).toBeTruthy();
    const all = loadAllMarketStores();
    expect(all.length).toBe(beforeCount + 1);
    expect(all.some((s) => s.name === 'Abşeron Elektrik Market')).toBe(true);
  });

  it('3. edits an open job (multi-photo + urgent) and supports mutual employer rating on completed job', () => {
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Köhnə başlıq',
      exactAddressNote: 'Yasamal r.',
      exactCoords: { lat: 40.39, lng: 49.82 },
      price: 80,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_1',
      employerName: 'Elşən M.',
      countryCode: 'AZ',
      photoDataUrls: ['data:image/png;base64,AAA'],
    });

    updateJobListing(job.id, 'emp_1', {
      title: 'Yenilənmiş təcili elektrik işi',
      price: 115,
      urgent: true,
      photoDataUrls: ['data:image/png;base64,AAA', 'data:image/png;base64,BBB'],
    });
    const updatedJob = loadJobs().find((j) => j.id === job.id)!;
    expect(updatedJob.title).toBe('Yenilənmiş təcili elektrik işi');
    expect(updatedJob.price).toBe(115);
    expect(updatedJob.urgent).toBe(true);
    expect(updatedJob.photoDataUrls?.length).toBe(2);

    reserveJobByWorker(job.id, {
      workerId: 'wrk_1',
      workerName: 'Rəşad Usta',
      professionId: 'electrician',
      rating: 4.8,
      completedJobs: 12,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-USR-1001',
    });
    approveWorkerForJob(job.id, 'wrk_1', 'emp_1');
    const assignedJob = loadJobs().find((j) => j.id === job.id)!;
    completeJobWithPin(job.id, assignedJob.handoverPin, 'emp_1');

    const afterRate = rateCompletedJobEmployer(job.id, 'wrk_1', 5, 'Çox nəzakətli işsahibi');
    const ratedJob = afterRate.find((j) => j.id === job.id)!;
    expect(ratedJob.employerRatingGiven).toBe(5);
    expect(ratedJob.employerReviewComment).toBe('Çox nəzakətli işsahibi');
  });

  it('4. supports personal message user search, edit, delete, and read receipts', () => {
    localStorage.setItem(
      'worklife_user_directory_v1',
      JSON.stringify({
        usr_dir_77: {
          uid: 'usr_dir_77',
          displayName: 'Kamran Elektrik',
          userIdCode: '77441122',
          phone: '+994557744112',
          activePortal: 'worker',
          updatedAtIso: new Date().toISOString(),
        },
      })
    );

    const found = searchWorkLifeUsers('77441122', 'usr_me');
    expect(found.length).toBe(1);
    expect(found[0].displayName).toBe('Kamran Elektrik');

    const threads = sendPersonalDirectMessage({
      threadId: 'dm_usr_me_usr_dir_77',
      senderUid: 'usr_me',
      senderName: 'Mən',
      text: 'Salam usta',
      peerIdIfNew: 'usr_dir_77',
      peerNameIfNew: 'Kamran Elektrik',
      peerRoleIfNew: 'worker',
    });
    expect(threads.length).toBeGreaterThan(0);
    const thread = threads[0];
    const msgId = thread.messages[0].id;

    editPersonalDirectMessage(thread.id, msgId, 'usr_me', 'Salam, sabah gələ bilərsiniz?');
    let reloaded = loadPersonalMessageThreads().find((t) => t.id === thread.id)!;
    expect(reloaded.messages[0].text).toBe('Salam, sabah gələ bilərsiniz?');
    expect(reloaded.messages[0].editedAtIso).toBeTruthy();

    markPersonalThreadRead(thread.id, 'usr_dir_77');
    reloaded = loadPersonalMessageThreads().find((t) => t.id === thread.id)!;
    expect(reloaded.messages[0].readBy).toContain('usr_dir_77');

    deletePersonalDirectMessage(thread.id, msgId, 'usr_me');
    reloaded = loadPersonalMessageThreads().find((t) => t.id === thread.id)!;
    expect(reloaded.messages[0].deleted).toBe(true);
  });

  it('5. opens in-app Privacy Policy & Terms modal documents in PrivacyScreen', async () => {
    const user = userEvent.setup();
    render(
      <TestShell>
        <PrivacyScreen onBack={vi.fn()} onShowToast={vi.fn()} />
      </TestShell>
    );

    await user.click(screen.getByTestId('privacy-open-policy-btn'));
    expect(screen.getByText(/Toplanan məlumatlar/i)).toBeTruthy();
  });

  it('6. filters notifications by category and dismisses individual notifications', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Yeni elektrik elanı',
      exactAddressNote: 'Nərimanov',
      exactCoords: { lat: 40.409, lng: 49.867 },
      price: 90,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_notif_1',
      employerName: 'Əli',
      countryCode: 'AZ',
    });
    const jobsWithRes = reserveJobByWorker(job.id, {
      workerId: 'wrk_n1',
      workerName: 'Orxan Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 15,
      verified: true,
      etaMinutes: 8,
      maskedProxy: 'WL-N1',
    });

    render(
      <TestShell>
        <NotificationsModule
          activePortal="employer"
          jobs={jobsWithRes}
          marketOrders={[]}
          callouts={[]}
          wallet={loadWallet()}
          onNavigateTarget={vi.fn()}
        />
      </TestShell>
    );

    await user.click(screen.getByTestId('notif-cat-job'));
    const dismissButtons = screen.getAllByLabelText('Bildirişi sil');
    expect(dismissButtons.length).toBeGreaterThan(0);

    await user.click(dismissButtons[0]);
    expect(loadDismissedNotificationIds().length).toBeGreaterThan(0);
  });

  it('7. hides demo transactions, salary calculator, and locks payment methods & receipts in PaymentsWalletModule', () => {
    const toastSpy = vi.fn();
    topUpWalletByIdCode({ idCode: '48291735', amount: 35, method: 'm10' });

    render(
      <TestShell>
        <PaymentsWalletModule
          wallet={loadWallet()}
          userIdCode="48291735"
          onShowToast={toastSpy}
        />
      </TestShell>
    );

    expect(screen.queryByTestId('wallet-tx-search-input')).not.toBeInTheDocument();
    expect(screen.queryByText(/Son əməliyyatlar/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ID Kod ilə Hesaba Pul Yüklə/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('wallet-payment-methods-locked')).toBeDisabled();
    expect(screen.getByTestId('wallet-receipts-locked')).toBeDisabled();
  });
});
