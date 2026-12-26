import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { MapCanvas } from '../../modules/map/components/MapCanvas.tsx';
import { MarketModule } from '../../modules/market/MarketModule.tsx';
import { MessagesHubView } from '../../modules/messages/MessagesHubView.tsx';
import { NotificationsModule } from '../../modules/notifications/NotificationsModule.tsx';
import {
  advanceMaterialOrderStatus,
  cancelJobListing,
  createJobListing,
  createMarketPromotion,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadJobs,
  loadWallet,
  sendMaterialOrderMessage,
  sendPersonalDirectMessage,
} from '../../services/worklifeStore.ts';
import {
  resetDispatchedNotificationsForTests,
  setSystemNotificationsEnabled,
  syncNativeNotificationSettings,
} from '../../services/systemNotificationBridge.ts';

function Shell({
  children,
  portal = 'worker',
}: {
  children: React.ReactNode;
  portal?: 'worker' | 'employer' | 'market' | 'delivery';
}) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId={`v15_${portal}`} defaultPresetPortal={portal} allowMultiPortalDemo>
          {children}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v15 — All 12 Confirmed Fixes', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetDispatchedNotificationsForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete window.WorkLifeNativeBridge;
  });

  it('#1 auto-closes and permanently deletes cancelled jobs (including stale cancelled records in storage)', () => {
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Ləğv olunacaq elektrik işi',
      exactAddressNote: 'Yasamal',
      exactCoords: { lat: 40.38, lng: 49.82 },
      price: 45,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_v15',
      employerName: 'Rəşad',
    });

    // Inject a stale cancelled job directly into localStorage to mimic old persisted bug
    const stale = [
      ...loadJobs(),
      {
        ...job,
        id: 'job_stale_cancelled_99',
        jobNumber: 999,
        title: 'Köhnə ləğv edilmiş elan',
        status: 'cancelled',
      },
    ];
    window.localStorage.setItem('worklife_jobs_v3', JSON.stringify(stale));

    // loadJobs() immediately purges stale cancelled jobs
    expect(loadJobs().some((j) => j.id === 'job_stale_cancelled_99')).toBe(false);

    // Cancelling an open job immediately removes it and stores deletion tombstone
    cancelJobListing(job.id, 'emp_v15');
    expect(loadJobs().some((j) => j.id === job.id)).toBe(false);
    const deletedRaw = window.localStorage.getItem('worklife_deleted_job_ids_v1') || '';
    expect(deletedRaw).toContain(job.id);
  });

  it('#2 & #3 removes Ən yaxın / Bütün Azərbaycan selects under Worker map and enforces touch-none single-finger pan', () => {
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Santexnika təmiri',
      exactAddressNote: 'Nərimanov',
      exactCoords: { lat: 40.402, lng: 49.865 },
      price: 60,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_2',
      employerName: 'Kamran',
    });

    const ref = { current: null as HTMLDivElement | null };

    render(
      <Shell portal="worker">
        <WorkerMapView
          currentUid="wrk_1"
          currentName="Usta Tural"
          contactPhone="+994501112233"
          whatsappPhone="+994501112233"
          email="tural@example.com"
          userPos={{ lat: 40.40, lng: 49.86 }}
          isOnline
          onToggleOnline={vi.fn()}
          currentTier="standart"
          onSelectTier={vi.fn()}
          radiusKm={10}
          onChangeRadius={vi.fn()}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          allOpenJobsCount={1}
          workerVisibleEntries={[
            { job, displayCoords: job.approxCoords, distanceKm: 1.2, isAssignedToMe: false },
          ]}
          activeEntry={null}
          activeRoadRoute={null}
          onSelectJobId={vi.fn()}
          workerApprovedMarketJobs={[]}
          selectedWorkerMarketId={null}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn(() => true)}
          onShowToast={vi.fn()}
          renderMapCanvas={() => (
            <MapCanvas
              mapElRef={ref}
              theme="dark"
              pickingBoltLocation={false}
              onZoomIn={vi.fn()}
              onZoomOut={vi.fn()}
              onRecenter={vi.fn()}
            />
          )}
        />
      </Shell>
    );

    expect(screen.queryByTestId('worker-jobs-sort-select')).not.toBeInTheDocument();
    expect(screen.queryByTestId('worker-region-filter')).not.toBeInTheDocument();
    expect(screen.queryByText('Ən yaxın')).not.toBeInTheDocument();
    expect(screen.queryByText('Bütün Azərbaycan')).not.toBeInTheDocument();
    expect(screen.getByTestId('worker-jobs-search-input')).toBeInTheDocument();
    expect(screen.getByTestId('map-canvas-container')).toHaveClass('touch-none');
  });

  it('#4, #5, #6 adds X button + left/right swipe delete on notifications and Təmizlə beside Yenilə in Notifications & Messages', () => {
    const baseWallet = loadWallet();
    const walletWith3 = {
      ...baseWallet,
      transactions: [
        {
          id: 'tx_v15_1',
          title: 'Ödəniş bildirişi 1',
          amount: 40,
          method: 'cash' as const,
          type: 'payout_release' as const,
          createdAtIso: new Date().toISOString(),
        },
        {
          id: 'tx_v15_2',
          title: 'Ödəniş bildirişi 2',
          amount: 55,
          method: 'cash' as const,
          type: 'payout_release' as const,
          createdAtIso: new Date().toISOString(),
        },
        {
          id: 'tx_v15_3',
          title: 'Ödəniş bildirişi 3',
          amount: 70,
          method: 'cash' as const,
          type: 'payout_release' as const,
          createdAtIso: new Date().toISOString(),
        },
      ],
    };

    const { unmount } = render(
      <Shell portal="worker">
        <NotificationsModule
          activePortal="worker"
          jobs={[]}
          marketOrders={[]}
          callouts={[]}
          wallet={walletWith3}
          onNavigateTarget={vi.fn()}
        />
      </Shell>
    );

    const refreshBtn = screen.getByTestId('notifications-refresh-btn');
    const clearBtn = screen.getByTestId('notifications-clear-all-btn');
    expect(refreshBtn).toBeInTheDocument();
    expect(clearBtn).toBeInTheDocument();
    expect(clearBtn).toHaveTextContent('Hamısını təmizlə');

    // #4: Right-side X button dismisses notification 1
    fireEvent.click(screen.getByTestId('notif-dismiss-btn-notif-tx-tx_v15_1'));
    expect(screen.queryByTestId('notif-card-notif-tx-tx_v15_1')).not.toBeInTheDocument();

    // #5a: Swipe left dismisses notification 2
    const card2 = screen.getByTestId('notif-card-notif-tx-tx_v15_2');
    fireEvent.touchStart(card2, { touches: [{ clientX: 240, clientY: 20 }] });
    fireEvent.touchMove(card2, { touches: [{ clientX: 110, clientY: 22 }] });
    fireEvent.touchEnd(card2);
    expect(screen.queryByTestId('notif-card-notif-tx-tx_v15_2')).not.toBeInTheDocument();

    // #5b: Swipe right dismisses notification 3
    const card3 = screen.getByTestId('notif-card-notif-tx-tx_v15_3');
    fireEvent.touchStart(card3, { touches: [{ clientX: 40, clientY: 20 }] });
    fireEvent.touchMove(card3, { touches: [{ clientX: 160, clientY: 22 }] });
    fireEvent.touchEnd(card3);
    expect(screen.queryByTestId('notif-card-notif-tx-tx_v15_3')).not.toBeInTheDocument();
    unmount();

    // Messages hub: Yenilə + Təmizlə side by side
    sendPersonalDirectMessage({
      threadId: 'dm_clear_test_1',
      senderUid: 'peer_1',
      senderName: 'Elçin Usta',
      text: 'Salam, qiymət nə qədərdir?',
      peerIdIfNew: 'usr_msg_1',
      peerNameIfNew: 'Tural',
      peerRoleIfNew: 'Usta',
    });

    render(
      <Shell portal="worker">
        <MessagesHubView
          activePortal="worker"
          userUid="usr_msg_1"
          userName="Tural"
          jobs={[]}
          marketOrders={[]}
          onShowToast={vi.fn()}
        />
      </Shell>
    );

    expect(screen.getByTestId('messages-refresh-btn')).toHaveTextContent('Yenilə');
    const msgClearBtn = screen.getByTestId('messages-clear-all-btn');
    expect(msgClearBtn).toHaveTextContent('Təmizlə');
    expect(screen.getByTestId('chat-row-dm_clear_test_1')).toBeInTheDocument();

    fireEvent.click(msgClearBtn);
    expect(screen.queryByTestId('chat-row-dm_clear_test_1')).not.toBeInTheDocument();
  });

  it('#8 syncs notifications-enabled setting and user context to native lock-screen bridge', () => {
    const syncSpy = vi.fn();
    window.WorkLifeNativeBridge = { syncNotificationSettings: syncSpy };

    syncNativeNotificationSettings('usr_lock_1', 'worker');
    expect(syncSpy).toHaveBeenCalledWith(true, 'usr_lock_1', 'worker');

    setSystemNotificationsEnabled(false);
    expect(syncSpy).toHaveBeenCalledWith(false, '', '');
  });

  it('#9, #10, #11, #12 activates all 4 yellow Market hero panels, disables Vitrin & Search with notice, and redesigns store cards with contacts, worker messages, X & swipe-right', () => {
    createMarketPromotion({
      storeId: 'mkt_elektrik_1',
      storeName: 'VoltPro Elektrik Mərkəzi',
      title: 'Kabel aksiyası',
      badgeText: '-15%',
      description: 'Ustalar üçün xüsusi endirim',
      coords: { lat: 40.402, lng: 49.869 },
      address: 'Təbriz 68',
    });

    const orders1 = createMaterialOrder({
      jobId: 'job_mkt_1',
      jobNumber: 701,
      storeId: 'mkt_elektrik_1',
      storeName: 'VoltPro Elektrik Mərkəzi',
      workerName: 'Orxan Elektrik',
      workerPhone: '+994509998877',
      workerProfession: 'electrician',
      employerName: 'Sənan',
      jobAddress: 'Nərimanov r.',
      itemsSummary: '100m kabel lazımdır',
      totalAmount: 50,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_orxan',
    });
    const orderId = orders1[0].id;
    sendMaterialOrderMessage(orderId, 'worker', 'Salam, 3x2.5 mis kabel varmı?');
    advanceMaterialOrderStatus(orderId, 'employer_approved', 'market', 'Təsdiq');
    const disp = dispatchMaterialOrderToCourier(orderId, 'Nihad Kuryer', 'WL-QR-701');
    const orders = disp.orders;

    render(
      <Shell portal="market">
        <MarketModule
          activePortal="market"
          jobs={[]}
          orders={orders}
          onOrdersChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );

    // #9: All 4 yellow hero KPI buttons open their own dedicated modal panel
    fireEvent.click(screen.getByTestId('market-hero-promos-btn'));
    expect(screen.getByTestId('market-promos-modal')).toHaveTextContent('Kabel aksiyası');
    fireEvent.click(screen.getByRole('button', { name: 'Bağla' }));

    fireEvent.click(screen.getByTestId('market-hero-pending-btn'));
    expect(screen.getByTestId('market-pending-workers-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bağla' }));

    fireEvent.click(screen.getByTestId('market-hero-couriers-btn'));
    expect(screen.getByTestId('market-active-couriers-modal')).toHaveTextContent('Nihad Kuryer');
    fireEvent.click(screen.getByRole('button', { name: 'Bağla' }));

    fireEvent.click(screen.getByTestId('market-hero-revenue-btn'));
    expect(screen.getByTestId('market-revenue-modal')).toHaveTextContent('50 ₼');
    fireEvent.click(screen.getByRole('button', { name: 'Bağla' }));

    // #10: Vitrin & Reklam tab is disabled with "Gələcəkdə aktiv ediləcək"
    const disabledTab = screen.getByTestId('market-tab-catalog-disabled');
    expect(disabledTab).toBeDisabled();
    expect(disabledTab).toHaveTextContent('Gələcəkdə aktiv ediləcək');

    // #11: Search input is disabled with "Gələcəkdə aktiv ediləcək"
    expect(screen.getByTestId('market-search-disabled-input')).toBeDisabled();
    expect(screen.getByTestId('market-search-coming-soon')).toHaveTextContent(
      'Gələcəkdə aktiv ediləcək'
    );

    // #12: Priced product buttons removed; store info, Usta/İşsahibi əlaqə, contacted workers & messages shown
    expect(screen.queryByText(/Schneider 25A Avtomat Qoruyucu/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Legrand İkili Torpaqlı Rozetka/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('contact-worker-btn-mkt_elektrik_1')).toBeInTheDocument();
    expect(screen.getByTestId('contact-employer-btn-mkt_elektrik_1')).toBeInTheDocument();

    const contactOpenBtn = screen.getByTestId(`store-contact-open-order_${orderId}`);
    expect(contactOpenBtn).toHaveTextContent('Orxan Elektrik');
    fireEvent.click(contactOpenBtn);
    expect(screen.getByTestId(`store-contact-messages-order_${orderId}`)).toHaveTextContent(
      'Salam, 3x2.5 mis kabel varmı?'
    );

    // Swipe right on contacted person card removes it
    const contactCard = screen.getByTestId(`store-contact-card-order_${orderId}`);
    fireEvent.touchStart(contactCard, { touches: [{ clientX: 20, clientY: 20 }] });
    fireEvent.touchMove(contactCard, { touches: [{ clientX: 140, clientY: 22 }] });
    fireEvent.touchEnd(contactCard);
    expect(screen.queryByTestId(`store-contact-card-order_${orderId}`)).not.toBeInTheDocument();

    // Small X button on store card dismisses store card
    fireEvent.click(screen.getByTestId('store-card-dismiss-btn-mkt_elektrik_1'));
    expect(screen.queryByTestId('store-card-mkt_elektrik_1')).not.toBeInTheDocument();
  });
});
