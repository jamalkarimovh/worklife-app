import { useState, type ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomNav, type MainTab } from '../../components/layout/BottomNav.tsx';
import { detectSystemLanguage, I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { AuthScreen } from '../../modules/auth/AuthScreen.tsx';
import { RulesTermsModal } from '../../modules/auth/components/RulesTermsModal.tsx';
import { DeliveryMapView } from '../../modules/map/components/DeliveryMapView.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { AccountScreen, type AccountSubView } from '../../modules/menu/AccountHubScreen.tsx';
import { SettingsScreen } from '../../modules/menu/account/SettingsScreen.tsx';
import { AdminThemesPanel } from '../../modules/admin/AdminThemesPanel.tsx';
import { SupportScreen } from '../../modules/menu/account/SupportScreen.tsx';
import { ProfileScreen } from '../../modules/menu/profile/ProfileScreen.tsx';
import { buildExternalAppLaunchPayload } from '../../services/externalAppLauncher.ts';
import {
  MARKET_STORES,
  approveWorkerForJob,
  completeMaterialDelivery,
  confirmMaterialReceivedByWorker,
  courierConfirmPickupFromMarket,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  getOrCreateCourierQrSession,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  loadPersonalMessageThreads,
  loadWallet,
  reserveJobByWorker,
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

describe('WorkLife v5 real-test feedback suite (Handover/Tracking, X/Persistence, Auth/Law, Theme, Auto-Lang/TR, Multimedia/DM/Apps)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-wl-theme');
  });

  it('1. executes full Courier pickup -> handover -> Worker Profile confirm -> Market live tracking + notification + X dismiss', async () => {
    const user = userEvent.setup();
    const store = MARKET_STORES[0];
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Şit yığımı və kabel',
      exactAddressNote: 'Yasamal r., Şərifzadə küç. 24',
      exactCoords: { lat: 40.391, lng: 49.812 },
      price: 120,
      paymentMethod: 'card',
      urgent: true,
      employerId: 'emp_track_1',
      employerName: 'Tural İşsahibi',
    });
    reserveJobByWorker(job.id, {
      workerId: 'demo_user_worklife',
      workerName: 'Elvin Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 12,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-TRK-1',
    });
    approveWorkerForJob(job.id, 'demo_user_worklife', 'emp_track_1');

    const ordersAfterCreate = createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Elvin Usta',
      workerPhone: '+994 50 555 22 33',
      workerProfession: 'electrician',
      employerName: 'Tural İşsahibi',
      deliveryMethod: 'delivery',
      paymentMethod: 'card',
      itemsSummary: 'Avtomat 16A x4',
      totalAmount: 48,
      jobAddress: job.exactAddressNote,
      jobCoords: job.exactCoords,
      workerConfirmed: true,
      actorUid: 'demo_user_worklife',
    });
    const order = ordersAfterCreate[0];
    const qrSession = getOrCreateCourierQrSession();
    dispatchMaterialOrderToCourier(order.id, qrSession.courierName, qrSession.qrCode);

    const { rerender: rerenderDelivery } = render(
      <TestShell>
        <DeliveryMapView
          courierTier="ultra"
          userPos={store.coords}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={loadMarketOrders()}
          onOrdersUpdated={vi.fn()}
          courierRoadRoutes={{}}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </TestShell>
    );

    const pickupBtn = screen.getByTestId('courier-pickup-btn');
    expect(pickupBtn.textContent).toContain('Malı təhvil aldım');
    await user.click(pickupBtn);
    expect(loadMarketOrders().find((o) => o.id === order.id)?.courierPickedUpAtIso).toBeTruthy();

    rerenderDelivery(
      <TestShell>
        <DeliveryMapView
          courierTier="ultra"
          userPos={store.coords}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={loadMarketOrders()}
          onOrdersUpdated={vi.fn()}
          courierRoadRoutes={{}}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </TestShell>
    );

    const handoverBtn = screen.getByTestId('courier-handover-btn');
    expect(handoverBtn.textContent).toContain('Təhvil aldığım malı ustaya təhvil verdim');
    await user.click(handoverBtn);
    expect(loadMarketOrders().find((o) => o.id === order.id)?.status).toBe('courier_delivered');

    // Market opens live Kuryer İzləmə modal while courier_delivered is active
    const { rerender: rerenderMarket } = render(
      <TestShell>
        <MarketMapView
          contactPhone="+994 50 777 00 11"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={store.id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={loadJobs()}
          marketPromos={loadMarketPromotions()}
          onPromosUpdated={vi.fn()}
          marketOrders={loadMarketOrders()}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </TestShell>
    );

    await user.click(screen.getByTestId('market-live-tracking-btn'));
    expect(screen.getByTestId(`tracking-order-card-${order.id}`)).toBeInTheDocument();

    // Worker opens ProfileScreen (with signed-in worker session) and clicks "Malı təhvil aldım"
    localStorage.setItem(
      'worklife_public_account_main_v3',
      JSON.stringify({
        uid: 'demo_user_worklife',
        displayName: 'Elvin Usta',
        userIdCode: '22334455',
        primaryPortal: 'worker',
        ownedPortals: ['worker'],
        rating: 4.9,
        completedJobs: 12,
        subscriptionTier: 'standart',
        createdAtIso: new Date().toISOString(),
      })
    );
    render(
      <TestShell>
        <ProfileScreen activePortal="worker" onChangePortal={vi.fn()} onShowToast={vi.fn()} />
      </TestShell>
    );

    const profileConfirmBtn = screen.getByTestId(`profile-confirm-received-${order.id}`);
    await user.click(profileConfirmBtn);
    const updatedOrder = loadMarketOrders().find((o) => o.id === order.id);
    expect(updatedOrder?.status).toBe('delivered');
    expect(updatedOrder?.workerReceivedAtIso).toBeTruthy();

    // Market sees both courier handover & worker receipt banner and can dismiss it via top-right X
    rerenderMarket(
      <TestShell>
        <MarketMapView
          contactPhone="+994 50 777 00 11"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={store.id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={loadJobs()}
          marketPromos={loadMarketPromotions()}
          onPromosUpdated={vi.fn()}
          marketOrders={loadMarketOrders()}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </TestShell>
    );

    expect(screen.getByTestId('market-handover-completed-banner')).toBeInTheDocument();
    await user.click(screen.getByTestId(`dismiss-market-delivered-${order.id}`));
    expect(screen.queryByTestId('market-handover-completed-banner')).not.toBeInTheDocument();
  });

  it('2. preserves tab state across BottomNav tab switches via IndexedStack keep-alive pattern', async () => {
    const user = userEvent.setup();

    function KeepAliveHarness() {
      const [activeTab, setActiveTab] = useState<MainTab>('map');
      const [mountedTabs, setMountedTabs] = useState<MainTab[]>(['map']);
      const [draft, setDraft] = useState('');

      const switchTab = (next: MainTab) => {
        setMountedTabs((prev) => (prev.includes(next) ? prev : [...prev, next]));
        setActiveTab(next);
      };

      return (
        <div>
          {(activeTab === 'map' || mountedTabs.includes('map')) && (
            <div className={activeTab === 'map' ? 'block' : 'hidden'}>
              <input
                aria-label="Yarımçıq iş qeydi"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            </div>
          )}
          {(activeTab === 'menu' || mountedTabs.includes('menu')) && (
            <div className={activeTab === 'menu' ? 'block' : 'hidden'}>
              <p>Menyu görünüşü</p>
            </div>
          )}
          <BottomNav
            activeTab={activeTab}
            onSelectTab={switchTab}
            menuBadgeCount={0}
          />
        </div>
      );
    }

    render(
      <TestShell>
        <KeepAliveHarness />
      </TestShell>
    );

    const noteInput = screen.getByLabelText('Yarımçıq iş qeydi') as HTMLInputElement;
    await user.type(noteInput, 'Yarımçıq elan məlumatı');
    await user.click(screen.getByText('Menyu'));
    await user.click(screen.getByText('Xəritə'));
    expect((screen.getByLabelText('Yarımçıq iş qeydi') as HTMLInputElement).value).toBe(
      'Yarımçıq elan məlumatı'
    );
  });

  it('3. shows Auth footer user-rights note and AR Constitution + anti-plagiarism/anti-fraud rules', () => {
    render(
      <TestShell>
        <AuthScreen />
      </TestShell>
    );
    expect(screen.getByTestId('auth-rights-reserved')).toHaveTextContent(
      '© 2026 WorkLife · Bütün istifadəçi hüquqları qorunur'
    );

    render(
      <TestShell>
        <RulesTermsModal
          acceptedRules={false}
          acceptedSecurity={false}
          onChangeRules={vi.fn()}
          onChangeSecurity={vi.fn()}
          onClose={vi.fn()}
        />
      </TestShell>
    );
    expect(screen.getByTestId('terms-ar-law-section')).toHaveTextContent(
      'Azərbaycan Respublikasının Konstitusiyası'
    );
    expect(screen.getByTestId('terms-anti-fraud-section')).toHaveTextContent('Plagiat (Plaqarizm)');
  });

  it('4. allows regular users to open Themes in Settings and apply all 4 global themes', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <TestShell>
        <SettingsScreen onBack={vi.fn()} onShowToast={vi.fn()} />
      </TestShell>
    );

    // Regular user CAN open Themes and switch themes directly
    const themeBtn = screen.getByTestId('settings-theme-btn');
    expect(themeBtn).toBeInTheDocument();
    await user.click(themeBtn);
    expect(screen.getByTestId('settings-theme-gallery')).toBeInTheDocument();
    await user.click(screen.getByTestId('theme-preset-emerald-nordic'));
    expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('emerald-nordic');
    unmount();

    // Admin/Super Admin switches full global theme via AdminThemesPanel
    render(
      <TestShell>
        <AdminThemesPanel actorUid="usr_super" onShowToast={vi.fn()} />
      </TestShell>
    );
    await user.click(screen.getByTestId('admin-theme-card-warm-sand'));
    expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('warm-sand');
    await user.click(screen.getByTestId('admin-theme-card-royal-obsidian'));
    expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('royal-obsidian');
  });

  it('5. auto-detects phone language and switches cleanly to complete Turkish (tr) locale', async () => {
    const user = userEvent.setup();
    expect(detectSystemLanguage(['tr-TR'])).toBe('tr');
    expect(detectSystemLanguage(['en-US'])).toBe('en');
    expect(detectSystemLanguage(['ru-RU'])).toBe('ru');

    render(
      <TestShell>
        <SettingsScreen onBack={vi.fn()} onShowToast={vi.fn()} />
      </TestShell>
    );

    await user.click(screen.getByTestId('lang-option-tr'));
    expect(document.documentElement.lang).toBe('tr');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ayarlar');
  });

  it('6. supports photo and voice messages in SupportScreen', async () => {
    const user = userEvent.setup();
    render(
      <TestShell>
        <SupportScreen onBack={vi.fn()} onShowToast={vi.fn()} />
      </TestShell>
    );

    // Record and stop fallback voice message
    await user.click(screen.getByTestId('support-voice-btn'));
    await user.click(screen.getByTestId('support-voice-btn'));
    expect(document.querySelector('audio')).toBeTruthy();

    // Attach image file
    const file = new File(['mock-img'], 'problem.png', { type: 'image/png' });
    fireEvent.change(screen.getByTestId('support-image-input'), {
      target: { files: [file] },
    });
    expect(await screen.findByAltText('Dəstək əlavəsi')).toBeInTheDocument();
  });

  it('7. navigates AccountHub -> Şəxsi mesajlar and sends personal direct messages', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'worklife_public_account_main_v3',
      JSON.stringify({
        uid: 'demo_user_worklife',
        displayName: 'Elvin Usta',
        userIdCode: '22334455',
        primaryPortal: 'worker',
        ownedPortals: ['worker'],
        rating: 4.9,
        completedJobs: 12,
        subscriptionTier: 'standart',
        createdAtIso: new Date().toISOString(),
      })
    );

    function HubHarness() {
      const [subView, setSubView] = useState<AccountSubView>('personal_messages');
      return (
        <TestShell>
          <AccountScreen
            subView={subView}
            onChangeSubView={setSubView}
            activePortal="worker"
            wallet={loadWallet()}
            onChangePortal={vi.fn()}
            onShowToast={vi.fn()}
          />
        </TestShell>
      );
    }

    render(<HubHarness />);
    expect(screen.getByTestId('personal-messages-screen')).toBeInTheDocument();

    await user.type(screen.getByTestId('personal-msg-input'), 'Salam, material hazırdır?');
    await user.click(screen.getByTestId('personal-msg-send-btn'));

    const threads = loadPersonalMessageThreads();
    expect(threads[0].messages.some((m) => m.text === 'Salam, material hazırdır?')).toBe(true);
  });

  it('8. builds deep links & Android package routing payloads for Bolt, Uber, and Waze', () => {
    const origin = { lat: 40.4093, lng: 49.8671 };
    const dest = { lat: 40.3912, lng: 49.8255 };

    const bolt = buildExternalAppLaunchPayload('bolt', origin, dest, 'Təmir ünvanı');
    const uber = buildExternalAppLaunchPayload('uber', origin, dest, 'Təmir ünvanı');
    const waze = buildExternalAppLaunchPayload('waze', origin, dest, 'Təmir ünvanı');

    expect(bolt.nativeUri).toContain('bolt://ride?');
    expect(bolt.packageName).toBe('ee.mtakso.client');
    expect(uber.webUrl).toContain('https://m.uber.com/ul/');
    expect(uber.packageName).toBe('com.ubercab');
    expect(waze.nativeUri).toContain('waze://?ll=');
    expect(waze.packageName).toBe('com.waze');
  });

  it('9. keeps completeMarketDelivery & confirmMaterialReceivedByWorker store invariants intact', () => {
    const store = MARKET_STORES[0];
    const orders = createMaterialOrder({
      jobId: 'job_inv_1',
      jobNumber: 909,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Orxan Usta',
      employerName: 'Vüqar',
      deliveryMethod: 'delivery',
      paymentMethod: 'card',
      itemsSummary: 'Boru 20mm',
      totalAmount: 30,
      jobAddress: 'Bakı, Yasamal',
      jobCoords: { lat: 40.39, lng: 49.81 },
      workerConfirmed: true,
      actorUid: 'w_1',
    });
    const order = orders[0];
    dispatchMaterialOrderToCourier(order.id, 'Rəşad Kuryer', 'WL-KRY-DEMO1');
    courierConfirmPickupFromMarket(order.id);
    completeMaterialDelivery(order.id);
    const done = confirmMaterialReceivedByWorker(order.id, 'w_1');
    const finalOrder = done.find((o) => o.id === order.id);
    expect(finalOrder?.status).toBe('delivered');
    expect(finalOrder?.workerConfirmed).toBe(true);
    expect(finalOrder?.courierPickedUpAtIso).toBeTruthy();
  });
});
