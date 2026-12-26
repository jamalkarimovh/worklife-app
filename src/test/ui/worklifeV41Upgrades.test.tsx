import { useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { NotificationsModule } from '../../modules/notifications/NotificationsModule.tsx';
import {
  clearRoadRouteCache,
  type RoadRouteResult,
} from '../../services/mobilityService.ts';
import {
  MARKET_STORES,
  advanceMaterialOrderStatus,
  createCourierCallout,
  createCustomMarketStore,
  createMaterialOrder,
  loadCourierCallouts,
  loadMarketOrders,
  loadWallet,
  markCourierArrived,
  subscribeWorkLifeState,
  type CourierCallout,
  type JobListing,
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

const jobOne: JobListing = {
  id: 'job_v41_1',
  jobNumber: 961,
  employerId: 'emp_v41_1',
  employerName: 'Kamran İşsahibi',
  employerMaskedProxy: '+994 ** *** ** 11',
  professionId: 'electrician',
  title: 'Elektrik xətti',
  exactAddressNote: 'Bakı, Yasamal, İnşaatçılar pr. 14',
  approxCoords: { lat: 40.3768, lng: 49.8262 },
  exactCoords: { lat: 40.3768, lng: 49.8262 },
  price: 120,
  currencySymbol: '₼',
  paymentMethod: 'cash',
  urgent: false,
  status: 'assigned',
  selectedWorkerId: 'wrk_v41_1',
  showMarketsToWorker: true,
  handoverPin: '4422',
  reservations: [],
  createdAtIso: '2026-12-22T10:00:00.000Z',
};

describe('WorkLife v41 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    clearRoadRouteCache();
  });

  it('1. Displays driving road route distance & ETA (not straight air-line) to homeowner and market', async () => {
    const jobRoadRoute: RoadRouteResult = {
      points: [
        [40.4093, 49.8671],
        [40.395, 49.85],
        [40.3768, 49.8262],
      ],
      distanceKm: 6.8,
      durationMinutes: 17,
      isRoadAccurate: true,
      travelMode: 'driving',
      maneuvers: [],
      azTrafficCompliant: true,
    };
    const marketRoadRoute: RoadRouteResult = {
      points: [
        [40.3768, 49.8262],
        [40.39, 49.85],
        [40.4028, 49.8698],
      ],
      distanceKm: 7.4,
      durationMinutes: 19,
      isRoadAccurate: true,
      travelMode: 'driving',
      maneuvers: [],
      azTrafficCompliant: true,
    };

    render(
      <Wrapper>
        <WorkerMapView
          currentUid="wrk_v41_1"
          currentName="Elvin Usta"
          contactPhone="+994 50 000 00 01"
          whatsappPhone="+994 50 000 00 01"
          email="elvin@worklife.az"
          userPos={{ lat: 40.4093, lng: 49.8671 }}
          isOnline
          onToggleOnline={vi.fn()}
          currentTier="standart"
          onSelectTier={vi.fn()}
          radiusKm={10}
          onChangeRadius={vi.fn()}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          allOpenJobsCount={0}
          workerVisibleEntries={[
            {
              job: jobOne,
              displayCoords: jobOne.exactCoords,
              distanceKm: 6.6,
              isAssignedToMe: true,
            },
          ]}
          activeEntry={{
            job: jobOne,
            displayCoords: jobOne.exactCoords,
            distanceKm: 6.6,
            isAssignedToMe: true,
          }}
          activeRoadRoute={jobRoadRoute}
          selectedMarketRoadRoute={marketRoadRoute}
          jobToMarketRoadRoute={marketRoadRoute}
          onSelectJobId={vi.fn()}
          workerApprovedMarketJobs={[jobOne]}
          selectedWorkerMarketId={MARKET_STORES[0].id}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn(() => true)}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="wrk-canvas" />}
        />
      </Wrapper>
    );

    expect(screen.getByTestId('worker-job-road-distance')).toHaveTextContent('6.8 km (yol)');
    expect(screen.getByTestId('worker-market-road-distance')).toHaveTextContent('7.4 km');
    expect(screen.getByTestId('worker-market-road-distance')).toHaveTextContent('~19 dəq');
  });

  it('2. Keeps parallel Market orders isolated inside Bildirişlər with per-order Kuryer çağır, vehicle picker, cancel, and dispatch controls', async () => {
    const o1List = createMaterialOrder({
      jobId: 'job_p1',
      jobNumber: 101,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerId: 'wrk_1',
      workerName: 'Usta Bir',
      employerName: 'İşsahibi A',
      jobAddress: 'Bakı, Nərimanov',
      itemsSummary: 'Avtomat 25A',
      totalAmount: 40,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_1',
    });
    const ord1Id = o1List[0].id;

    const o2List = createMaterialOrder({
      jobId: 'job_p2',
      jobNumber: 202,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerId: 'wrk_2',
      workerName: 'Usta İki',
      employerName: 'İşsahibi B',
      jobAddress: 'Bakı, Yasamal',
      itemsSummary: 'Kabel 3x2.5',
      totalAmount: 65,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_2',
    });
    const ord2Id = o2List[0].id;

    advanceMaterialOrderStatus(ord1Id, 'employer_approved', 'market', 'Qəbul edildi');
    advanceMaterialOrderStatus(ord2Id, 'employer_approved', 'market', 'Qəbul edildi');

    function NotifHarness() {
      const [orders, setOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
      const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());
      useEffect(() => {
        return subscribeWorkLifeState(() => {
          setOrders(loadMarketOrders());
          setCallouts(loadCourierCallouts());
        });
      }, []);
      return (
        <Wrapper>
          <NotificationsModule
            activePortal="market"
            jobs={[]}
            marketOrders={orders}
            callouts={callouts}
            wallet={loadWallet()}
            onNavigateTarget={vi.fn()}
            onMarketOrdersChanged={setOrders}
            onCalloutsChanged={setCallouts}
            onShowToast={vi.fn()}
          />
        </Wrapper>
      );
    }

    render(<NotifHarness />);

    expect(screen.getByTestId(`notif-order-courier-controls-${ord1Id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`notif-order-courier-controls-${ord2Id}`)).toBeInTheDocument();

    // Pick pickup truck ONLY for order 1 and call courier
    fireEvent.click(screen.getByTestId(`notif-vehicle-${ord1Id}-truck`));
    fireEvent.click(screen.getByTestId(`notif-call-courier-btn-${ord1Id}`));

    await waitFor(() => {
      // Order 1 now has a live callout status & cancel button
      expect(screen.getByTestId(`notif-callout-status-${ord1Id}`)).toBeInTheDocument();
      expect(screen.getByTestId(`notif-cancel-courier-btn-${ord1Id}`)).toBeInTheDocument();
      // Order 2 is STILL untouched and shows its own Call Courier button!
      expect(screen.getByTestId(`notif-call-courier-btn-${ord2Id}`)).toBeInTheDocument();
    });

    const createdCallout = loadCourierCallouts().find((c) => c.linkedOrderId === ord1Id);
    expect(createdCallout).toBeDefined();
    expect(createdCallout?.vehicleType).toBe('truck');

    // Courier arrives for Order 1 -> Dispatch button appears ONLY on Order 1
    markCourierArrived(createdCallout!.id);
    await waitFor(() => {
      expect(screen.getByTestId(`notif-dispatch-courier-btn-${ord1Id}`)).toBeInTheDocument();
      expect(screen.queryByTestId(`notif-dispatch-courier-btn-${ord2Id}`)).not.toBeInTheDocument();
    });
  });

  it('3. Expands Market map courier notification full-screen via Böyüt and collapses cleanly via Kiçilt', () => {
    const callouts = createCourierCallout({
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      storeAddress: MARKET_STORES[0].address,
      storeCoords: MARKET_STORES[0].coords,
      vehicleType: 'minivan',
      linkedOrderId: 'ord_exp_1',
      linkedJobNumber: 777,
      linkedWorkerName: 'Rauf Usta',
    });
    const arrivedCallouts = markCourierArrived(callouts[0].id);
    const callId = arrivedCallouts[0].id;

    render(
      <Wrapper>
        <MarketMapView
          contactPhone="+994 50 111 22 33"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={MARKET_STORES[0].id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[jobOne]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          courierCallouts={arrivedCallouts}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mkt-canvas" />}
        />
      </Wrapper>
    );

    expect(screen.queryByTestId('market-notif-fullscreen-overlay')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`market-notif-expand-btn-${callId}`));

    const overlay = screen.getByTestId('market-notif-fullscreen-overlay');
    expect(overlay).toBeInTheDocument();
    expect(overlay.className).toContain('fixed inset-0');
    expect(overlay).toHaveTextContent('#777');
    expect(overlay).toHaveTextContent('Rauf Usta');

    fireEvent.click(screen.getByTestId(`market-notif-collapse-btn-${callId}`));
    expect(screen.queryByTestId('market-notif-fullscreen-overlay')).not.toBeInTheDocument();
  });

  it('4. Does NOT freeze / loop infinitely when Worker taps a custom market store with no parent route', async () => {
    const customStore = createCustomMarketStore({
      name: 'Bakı Test İnşaat',
      specialtyAz: 'Elektrik və santexnika',
      address: 'Bakı, Nərimanov, Ağa Nemətulla 10',
      coords: { lat: 40.4085, lng: 49.8712 },
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        routes: [
          {
            distance: 5400,
            duration: 600,
            geometry: {
              coordinates: [
                [49.8262, 40.3768],
                [49.85, 40.39],
                [49.8712, 40.4085],
              ],
            },
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <Wrapper>
        <WorkerMapView
          currentUid="wrk_v41_1"
          currentName="Elvin Usta"
          contactPhone="+994 50 000 00 01"
          whatsappPhone="+994 50 000 00 01"
          email="elvin@worklife.az"
          userPos={{ lat: 40.3768, lng: 49.8262 }}
          isOnline
          onToggleOnline={vi.fn()}
          currentTier="standart"
          onSelectTier={vi.fn()}
          radiusKm={10}
          onChangeRadius={vi.fn()}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          allOpenJobsCount={0}
          workerVisibleEntries={[]}
          activeEntry={null}
          activeRoadRoute={null}
          selectedMarketRoadRoute={null}
          jobToMarketRoadRoute={null}
          onSelectJobId={vi.fn()}
          workerApprovedMarketJobs={[jobOne]}
          selectedWorkerMarketId={customStore.id}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn(() => true)}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="wrk-canvas" />}
        />
      </Wrapper>
    );

    await new Promise((r) => setTimeout(r, 120));

    expect(screen.getByTestId('worker-selected-market-card')).toBeInTheDocument();
    expect(screen.getByTestId('worker-market-road-distance')).toHaveTextContent('5.4 km');
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(1);
    vi.unstubAllGlobals();
  });
});
