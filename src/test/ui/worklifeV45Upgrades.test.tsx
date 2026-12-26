import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { CategoryOnboardingModal } from '../../modules/auth/components/CategoryOnboardingModal.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import { loadMapTheme, saveMapTheme } from '../../modules/map/mapThemeStore.ts';
import { MarketArchiveView } from '../../modules/market/components/MarketArchiveView.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { clearRoadRouteCache } from '../../services/mobilityService.ts';
import {
  advanceMaterialOrderStatus,
  approveWorkerForJob,
  createJobListing,
  createMaterialOrder,
  loadJobs,
  loadMarketOrders,
  reserveJobByWorker,
  upsertRegisteredMarketStore,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

describe('WorkLife v45 Upgrades (A1–A6, B1–B4, C1, C3)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    saveMapTheme('obsidian-gold');
    clearRoadRouteCache();
  });

  it('A1, A2, A3: hides redundant subscription badge, courier mode switcher, and 3rd Market map layer tab', () => {
    const wrk = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v45_wrk_map"
          activePortal="worker"
          viewMode="map"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenMapTab={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.queryByTestId('worker-subscription-disabled-badge')).not.toBeInTheDocument();
    wrk.unmount();

    const del = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v45_del_map"
          activePortal="delivery"
          viewMode="map"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenMapTab={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.queryByTestId('courier-mode-individual')).not.toBeInTheDocument();
    expect(screen.queryByTestId('courier-mode-company')).not.toBeInTheDocument();
    del.unmount();

    const mkt = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v45_mkt_map"
          activePortal="market"
          viewMode="map"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenMapTab={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByRole('button', { name: /Reklam \(/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tələb \(/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Kuryerlər \(/i })).not.toBeInTheDocument();
    mkt.unmount();
  });

  it('A5, B2, B4: supports 4-theme popover, bottom-left icon legend, and route refresh button on MapCanvas', () => {
    const toastSpy = vi.fn();
    render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v45_canvas"
          activePortal="worker"
          viewMode="map"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenMapTab={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onShowToast={toastSpy}
        />
      </Wrapper>
    );

    // A5: 4-theme popover
    fireEvent.click(screen.getByTestId('map-theme-popover-toggle'));
    expect(screen.getByTestId('map-theme-popover')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('map-popover-theme-midnight-slate'));
    expect(loadMapTheme()).toBe('midnight-slate');

    // B2: Icon legend toggle
    expect(screen.queryByTestId('map-legend-panel')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('map-legend-toggle'));
    expect(screen.getByTestId('map-legend-panel')).toBeInTheDocument();

    // B4: Route refresh button
    fireEvent.click(screen.getByTestId('map-refresh-route-btn'));
    expect(toastSpy).toHaveBeenCalledWith('Nəqliyyat yolu marşrutu yenilənir...');
  });

  it('A6 & B3: collapses general callout behind toggle when accepted orders exist and provides Show on Map in expanded overlay', () => {
    const store = upsertRegisteredMarketStore({
      ownerUid: 'mkt_v45_1',
      name: 'V45 Test Market',
      address: 'Bakı, Nərimanov',
      coords: { lat: 40.402, lng: 49.87 },
    });
    const created = createMaterialOrder({
      jobId: 'job_v45_1',
      jobNumber: 945,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Rəşad Usta',
      employerName: 'İşsahibi',
      itemsSummary: '10 ədəd kafel',
      totalAmount: 120,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'wrk_v45',
    });
    const targetOrder = created[0];
    advanceMaterialOrderStatus(targetOrder.id, 'employer_approved', 'market', 'Qəbul edildi');

    const onOpenMapTab = vi.fn();
    render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v45_mkt_ops"
          activePortal="market"
          viewMode="operations"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.402, lng: 49.87 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenMapTab={onOpenMapTab}
          onOpenOperationsTab={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // A6: General courier callout panel starts collapsed behind toggle
    const toggleBtn = screen.getByTestId('market-general-callout-toggle');
    expect(toggleBtn).toBeInTheDocument();
    expect(screen.queryByTestId('market-notif-expand-btn-callout-panel')).not.toBeInTheDocument();
    fireEvent.click(toggleBtn);
    expect(screen.getByTestId('market-notif-expand-btn-callout-panel')).toBeInTheDocument();

    // B3: Expanded overlay includes "Xəritədə göstər" button wired to map tab
    fireEvent.click(screen.getByTestId(`market-notif-expand-btn-${targetOrder.id}`));
    expect(screen.getByTestId('market-notif-fullscreen-overlay')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('market-expanded-show-on-map-btn'));
    expect(onOpenMapTab).toHaveBeenCalled();
  });

  it('B1: displays expandable nearest registered markets drawer on Worker map tab', () => {
    upsertRegisteredMarketStore({
      ownerUid: 'mkt_near_1',
      name: 'Yaxın İnşaat',
      address: 'Bakı, Təbriz küçəsi',
      coords: { lat: 40.401, lng: 49.861 },
    });
    upsertRegisteredMarketStore({
      ownerUid: 'mkt_near_2',
      name: 'Mərkəz Tikinti',
      address: 'Bakı, Azadlıq pr.',
      coords: { lat: 40.399, lng: 49.858 },
    });

    const createdJob = createJobListing({
      professionId: 'electrician',
      title: 'Borunun təmiri',
      exactAddressNote: 'Bakı, Nərimanov rayonu',
      exactCoords: { lat: 40.397, lng: 49.856 },
      price: 60,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_v45_1',
      employerName: 'İşsahibi',
    });
    reserveJobByWorker(createdJob.id, {
      workerId: 'usr_guest',
      workerName: 'Test Usta',
      professionId: 'electrician',
      experienceYears: 5,
      rating: 4.9,
      completedJobs: 10,
      verified: true,
      etaMinutes: 10,
      contactPhone: '+994 XX XXX XX XX',
      email: 'usta@example.com',
      bio: 'Peşəkar santexnik',
      maskedProxy: 'WL-TEST',
    });
    approveWorkerForJob(createdJob.id, 'usr_guest', 'emp_v45_1');

    render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v45_wrk_drawer"
          activePortal="worker"
          viewMode="map"
          jobs={loadJobs()}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenMapTab={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    const drawerBtn = screen.getByTestId('worker-nearest-markets-drawer-btn');
    expect(drawerBtn).toBeInTheDocument();
    fireEvent.click(drawerBtn);
    const drawer = screen.getByTestId('worker-nearest-markets-drawer');
    expect(drawer).toBeInTheDocument();
    expect(drawer.textContent).toContain('Yaxın İnşaat');
    expect(drawer.textContent).toContain('Mərkəz Tikinti');
  });

  it('C1: supports Market exact storefront pin picking from Map and Onboarding modal', () => {
    const toastSpy = vi.fn();
    const mapView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v45_mkt_pick"
          activePortal="market"
          viewMode="map"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.4028, lng: 49.8698 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenMapTab={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onShowToast={toastSpy}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('market-pick-own-location-btn'));
    expect(screen.getByTestId('market-location-pick-banner')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('market-location-pick-confirm-btn'));
    expect(screen.queryByTestId('market-location-pick-banner')).not.toBeInTheDocument();
    expect(toastSpy).toHaveBeenCalledWith(expect.stringContaining('Marketin dəqiq yeri yadda saxlanıldı'));
    mapView.unmount();

    const onPick = vi.fn();
    render(
      <Wrapper>
        <CategoryOnboardingModal
          account={{
            uid: 'mkt_onb_1',
            displayName: 'Yeni Market',
            accountType: 'individual',
            accountStatus: 'active',
            verified: true,
            rating: 5,
            completedJobs: 0,
            activePortal: 'market',
            ownedPortals: ['market'],
            categoryOnboardingCompleted: false,
            subscriptionTier: 'standart',
            countryCode: 'AZ',
            createdAtIso: '2026-12-22T10:00:00.000Z',
          }}
          activePortal="market"
          contactPhone="+994 XX XXX XX XX"
          email="market@example.com"
          onSave={vi.fn(() => ({ ok: true }))}
          onPickMarketLocationOnMap={onPick}
          onComplete={vi.fn()}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('onboarding-market-pick-map-btn'));
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it('A4 & C3: renders compact Menyu messages pill and X dismiss buttons on both delivered/rejected MarketArchiveView orders and MenuScreen history cards', () => {
    const orders: MaterialOrder[] = [
      {
        id: 'ord_rej_v45',
        jobId: 'job_r1',
        jobNumber: 101,
        storeId: 'st_1',
        storeName: 'Test Market',
        workerName: 'İmtina Usta',
        employerName: 'İşsahibi',
        itemsSummary: '1 kisə sement',
        totalAmount: 12,
        deliveryMethod: 'delivery',
        paymentMethod: 'cash',
        workerConfirmed: true,
        status: 'rejected',
        createdAtIso: '2026-12-22T10:00:00.000Z',
        messages: [],
      },
      {
        id: 'ord_del_v45',
        jobId: 'job_d1',
        jobNumber: 102,
        storeId: 'st_1',
        storeName: 'Test Market',
        workerName: 'Təhvil Usta',
        employerName: 'İşsahibi',
        itemsSummary: '2 banka boya',
        totalAmount: 36,
        deliveryMethod: 'pickup',
        paymentMethod: 'cash',
        workerConfirmed: true,
        status: 'delivered',
        createdAtIso: '2026-12-22T11:00:00.000Z',
        messages: [],
      },
    ];

    const archiveView = render(
      <Wrapper>
        <MarketArchiveView orders={orders} inline />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId('dismiss-archive-order-ord_rej_v45'));
    fireEvent.click(screen.getByTestId('dismiss-archive-order-ord_del_v45'));
    expect(screen.queryByTestId('dismiss-archive-order-ord_rej_v45')).not.toBeInTheDocument();
    expect(screen.queryByTestId('dismiss-archive-order-ord_del_v45')).not.toBeInTheDocument();
    archiveView.unmount();

    // Ensure MenuScreen history card dismiss works on delivered order
    const created = createMaterialOrder({
      jobId: 'job_hist_1',
      jobNumber: 205,
      storeId: 'st_h1',
      storeName: 'Tarixçə Market',
      workerName: 'Tarixçə Usta',
      employerName: 'İşsahibi',
      itemsSummary: '5 ədəd profil',
      totalAmount: 45,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'wrk_v45',
    });
    const histOrder = created[0];
    advanceMaterialOrderStatus(histOrder.id, 'delivered', 'market', 'Təhvil verildi');

    const menuHist = render(
      <Wrapper>
        <MenuScreen
          subView="history"
          onChangeSubView={vi.fn()}
          activePortal="worker"
          jobs={[]}
          orders={loadMarketOrders()}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    const histDismiss = screen.getByTestId(`dismiss-history-item-hist-word-${histOrder.id}`);
    expect(histDismiss).toBeInTheDocument();
    fireEvent.click(histDismiss);
    expect(screen.queryByTestId(`dismiss-history-item-hist-word-${histOrder.id}`)).not.toBeInTheDocument();
    menuHist.unmount();

    // Compact menu-messages-btn pill check on Menyu hub
    const menuHub = render(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="worker"
          jobs={[]}
          orders={[]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onOpenMessages={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    // Duplicate menu-messages-btn removed in v47 (TopBar already holds Messages)
    expect(screen.queryByTestId('menu-messages-btn')).not.toBeInTheDocument();
    menuHub.unmount();
  });
});
