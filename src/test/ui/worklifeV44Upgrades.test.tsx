import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import {
  MAP_THEMES,
  loadMapTheme,
  saveMapTheme,
} from '../../modules/map/mapThemeStore.ts';
import { SettingsScreen } from '../../modules/menu/account/SettingsScreen.tsx';
import {
  clearRoadRouteCache,
  fetchRoadRoute,
} from '../../services/mobilityService.ts';
import { mergeMarketCustomStoresJson } from '../../services/syncCrdt.ts';
import {
  advanceMaterialOrderStatus,
  createCourierCallout,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadCourierCallouts,
  loadMarketOrders,
  loadRegisteredMarketStores,
  openCourierCalloutDetails,
  updateCourierLiveCoords,
  upsertRegisteredMarketStore,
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

describe('WorkLife v44 Upgrades', () => {
  beforeEach(() => {
    window.localStorage.clear();
    saveMapTheme('obsidian-gold');
    clearRoadRouteCache();
  });

  it('1. Keeps Əməliyyatlar tab strictly focused on real active operations across Market, Worker, and Courier views', () => {
    // Market operations tab hides promo/demand switcher and shows empty state when no operations exist
    const mktView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v44_mkt_ops"
          activePortal="market"
          viewMode="operations"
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
    expect(screen.getByTestId('market-operations-empty')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reklam \(/i })).not.toBeInTheDocument();
    mktView.unmount();

    // Worker operations tab hides filter bar, subscription badge, and general open-job browse list
    const wrkView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v44_wrk_ops"
          activePortal="worker"
          viewMode="operations"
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
    expect(screen.getByTestId('worker-operations-empty')).toBeInTheDocument();
    expect(screen.queryByTestId('worker-map-filter-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('worker-subscription-disabled-badge')).not.toBeInTheDocument();
    wrkView.unmount();

    // Courier operations tab hides mode switcher & future subscription banner
    const delView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v44_del_ops"
          activePortal="delivery"
          viewMode="operations"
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
    expect(screen.getByTestId('delivery-operations-empty')).toBeInTheDocument();
    expect(screen.queryByTestId('courier-mode-individual')).not.toBeInTheDocument();
    expect(screen.queryByTestId('courier-subscription-future-banner')).not.toBeInTheDocument();
    delView.unmount();
  });

  it('2. Preserves registered market stores across devices via CRDT merge and loads registered market accounts without demo stores', () => {
    const storeA = JSON.stringify([
      {
        id: 'mkt_custom_a',
        ownerUid: 'usr_mkt_a',
        name: 'Əhməd Tikinti Market',
        address: 'Bakı, Nərimanov',
        coords: { lat: 40.402, lng: 49.862 },
        updatedAtIso: '2026-12-22T10:00:00.000Z',
      },
    ]);
    // Empty remote array must NOT wipe existing local registered market
    const merged = JSON.parse(mergeMarketCustomStoresJson(storeA, '[]')) as Array<{ id: string }>;
    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe('mkt_custom_a');

    // Directory market account appears even before marketName is customized
    window.localStorage.setItem(
      'worklife_user_directory_v1',
      JSON.stringify([
        {
          uid: 'usr_mkt_dir_1',
          userIdCode: '12345678',
          displayName: 'Yasamal İnşaat',
          activePortal: 'market',
          ownedPortals: ['employer', 'market'],
          marketCoords: { lat: 40.388, lng: 49.811 },
          updatedAtIso: new Date().toISOString(),
        },
      ])
    );
    const loaded = loadRegisteredMarketStores();
    expect(loaded.some((s) => s.name === 'Yasamal İnşaat')).toBe(true);
    expect(loaded.some((s) => s.id === 'mkt_elektrik_1')).toBe(false);
  });

  it('3. Races FOSSGIS OSRM mirror when primary OSRM fails and never draws synthetic air lines on the map', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('router.project-osrm.org')) {
        throw new Error('primary timeout');
      }
      return {
        ok: true,
        json: async () => ({
          routes: [
            {
              distance: 2450,
              duration: 420,
              geometry: {
                coordinates: [
                  [49.85, 40.39],
                  [49.855, 40.395],
                  [49.865, 40.402],
                ],
              },
              legs: [{ steps: [] }],
            },
          ],
        }),
      } as unknown as Response;
    });

    const route = await fetchRoadRoute(
      { lat: 40.39, lng: 49.85 },
      { lat: 40.402, lng: 49.865 },
      undefined,
      'driving'
    );
    expect(route.isRoadAccurate).toBe(true);
    expect(route.distanceKm).toBe(2.45);
    expect(route.points).toHaveLength(3);
    fetchSpy.mockRestore();

    // When fetch fails offline, CustomWorkLifeMap draws ZERO polylines (no fake straight air line)
    const offlineSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    upsertRegisteredMarketStore({
      ownerUid: 'usr_mkt_offline',
      name: 'Offline Test Market',
      address: 'Bakı',
      coords: { lat: 40.409, lng: 49.87 },
    });
    const mapView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v44_no_air_line"
          activePortal="worker"
          jobs={[
            {
              id: 'job_no_air',
              jobNumber: 944,
              employerId: 'emp_44',
              employerName: 'Elçin',
              employerMaskedProxy: '+994 ** *** ** 44',
              professionId: 'electrician',
              title: 'Kabel çəkilməsi',
              exactAddressNote: 'Nərimanov',
              approxCoords: { lat: 40.402, lng: 49.865 },
              exactCoords: { lat: 40.402, lng: 49.865 },
              price: 40,
              currencySymbol: '₼',
              paymentMethod: 'cash',
              urgent: false,
              status: 'assigned',
              handoverPin: '4321',
              selectedWorkerId: 'usr_guest',
              reservations: [],
              showMarketsToWorker: true,
              createdAtIso: new Date().toISOString(),
            },
          ]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(mapView.container.querySelectorAll('path.leaflet-interactive').length).toBe(0);
    mapView.unmount();
    offlineSpy.mockRestore();
  });

  it('4. Broadcasts live courier GPS coordinates into active callouts and dispatched orders', () => {
    const callout = createCourierCallout({
      storeId: 'mkt_v44_gps',
      storeName: 'GPS Market',
      storeAddress: 'Bakı',
      storeCoords: { lat: 40.405, lng: 49.86 },
    })[0];
    openCourierCalloutDetails(callout.id);

    const ord = createMaterialOrder({
      jobId: 'job_v44_gps',
      jobNumber: 955,
      storeId: 'mkt_v44_gps',
      storeName: 'GPS Market',
      workerName: 'Rəşad Usta',
      employerName: 'Səməd',
      itemsSummary: 'Boru',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      actorUid: 'usr_wrk_gps',
    })[0];
    advanceMaterialOrderStatus(ord.id, 'employer_approved', 'market', 'Qəbul edildi');
    dispatchMaterialOrderToCourier(ord.id, callout.courierName, callout.courierQrCode, 'sedan');

    const moved = updateCourierLiveCoords({ lat: 40.415, lng: 49.882 }, callout.courierName);
    expect(moved).toBe(true);

    const updatedCall = loadCourierCallouts().find((c) => c.id === callout.id)!;
    const updatedOrder = loadMarketOrders().find((o) => o.id === ord.id)!;
    expect(updatedCall.courierCoords.lat).toBeCloseTo(40.415, 3);
    expect(updatedOrder.courierCoords?.lng).toBeCloseTo(49.882, 3);
  });

  it('5. Exposes all 4 map themes in SettingsScreen and cycles them live on MapCanvas', () => {
    const toastSpy = vi.fn();
    const settingsView = render(
      <Wrapper>
        <SettingsScreen onBack={vi.fn()} onShowToast={toastSpy} />
      </Wrapper>
    );

    expect(screen.getByTestId('settings-map-theme-section')).toBeInTheDocument();
    for (const theme of MAP_THEMES) {
      expect(screen.getByTestId(`settings-map-theme-${theme.id}`)).toBeInTheDocument();
    }

    fireEvent.click(screen.getByTestId('settings-map-theme-emerald-nordic'));
    expect(loadMapTheme()).toBe('emerald-nordic');
    settingsView.unmount();

    const mapView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v44_themes"
          activePortal="worker"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    const canvas = screen.getByTestId('map-canvas-container');
    expect(canvas).toHaveAttribute('data-map-theme', 'emerald-nordic');

    // Cycling from emerald-nordic wraps back to obsidian-gold
    fireEvent.click(screen.getByTestId('map-style-toggle'));
    expect(canvas).toHaveAttribute('data-map-theme', 'obsidian-gold');
    expect(canvas).toHaveAttribute('data-map-style', 'obsidian');

    // Next click goes to warm-sand (daylight)
    fireEvent.click(screen.getByTestId('map-style-toggle'));
    expect(canvas).toHaveAttribute('data-map-theme', 'warm-sand');
    expect(canvas).toHaveAttribute('data-map-style', 'daylight');
    mapView.unmount();
  });
});
