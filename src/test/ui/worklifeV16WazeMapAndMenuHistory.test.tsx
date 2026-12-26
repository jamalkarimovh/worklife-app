import { createRef } from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { MapCanvas } from '../../modules/map/components/MapCanvas.tsx';
import { rotateScreenDragToMapPan } from '../../modules/map/hooks/useLeafletMap.ts';
import {
  computeTravelBearingDeg,
  shouldAcceptLocationUpdate,
} from '../../modules/map/hooks/useLiveGeolocation.ts';
import { useLiveHeading } from '../../modules/map/hooks/useLiveHeading.ts';
import { createUserDotIcon } from '../../modules/map/mapIcons.ts';
import { MenuScreen } from '../../modules/menu/MenuProfileModules.tsx';
import { buildWorkLifeNotifications } from '../../modules/notifications/notificationBuilder.ts';
import {
  loadWallet,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>{children}</AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife V16 — Single-Finger Pan, Waze Navigation Arrow & Clean Menu/History', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('rotates screen drag deltas accurately at 0°, 90°, 180°, and 270° for smooth single-finger panning', () => {
    // 0 deg (North-up): dragging finger right (+10, 0) pans map center left (-10, 0)
    const [x0, y0] = rotateScreenDragToMapPan(10, 0, 0);
    expect(x0).toBeCloseTo(-10, 5);
    expect(y0).toBeCloseTo(0, 5);

    // 90 deg (East-up, map rotated -90°): dragging finger UP (0, -10) pans map West (-10, 0)
    const [x90, y90] = rotateScreenDragToMapPan(0, -10, 90);
    expect(x90).toBeCloseTo(-10, 5);
    expect(y90).toBeCloseTo(0, 5);

    // 180 deg (South-up): dragging finger right (+10, 0) pans map center East (+10, 0)
    const [x180, y180] = rotateScreenDragToMapPan(10, 0, 180);
    expect(x180).toBeCloseTo(10, 5);
    expect(y180).toBeCloseTo(0, 5);

    // 270 deg (West-up): dragging finger UP (0, -10) pans map East (+10, 0)
    const [x270, y270] = rotateScreenDragToMapPan(0, -10, 270);
    expect(x270).toBeCloseTo(10, 5);
    expect(y270).toBeCloseTo(0, 5);
  });

  it('replaces blue dot with a Waze-style directional navigation arrow icon', () => {
    const icon = createUserDotIcon(135);
    const html = String(icon.options.html ?? '');
    expect(icon.options.className).toContain('wl-user-nav-arrow');
    expect(html).toContain('<svg');
    expect(html).toContain('rotate(135deg)');
    expect(html).toContain('data-heading="135"');
  });

  it('renders Waze heading-mode toggle and re-center pill when user pans away', () => {
    const mapElRef = createRef<HTMLDivElement | null>();
    const viewportElRef = createRef<HTMLDivElement | null>();
    const onToggleHeadingMode = vi.fn();
    const onRecenter = vi.fn();

    render(
      <Wrapper>
        <MapCanvas
          viewportElRef={viewportElRef}
          mapElRef={mapElRef}
          theme="dark"
          pickingBoltLocation={false}
          mapBearingDeg={92}
          wazeHeadingUp={true}
          isFollowingUser={false}
          onToggleHeadingMode={onToggleHeadingMode}
          onZoomIn={vi.fn()}
          onZoomOut={vi.fn()}
          onRecenter={onRecenter}
        />
      </Wrapper>
    );

    const container = screen.getByTestId('map-canvas-container');
    expect(container).toHaveAttribute('data-waze-heading-up', 'true');
    expect(container).toHaveAttribute('data-following-user', 'false');
    expect(container).toHaveAttribute('data-map-bearing', '92');

    fireEvent.click(screen.getByTestId('map-heading-mode-toggle'));
    expect(onToggleHeadingMode).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('map-recenter-pill'));
    expect(onRecenter).toHaveBeenCalledTimes(1);
  });

  it('keeps Menyu free of inline notifications and organizes completed history into Tarixçə + Notifications', () => {
    const deliveredOrder: MaterialOrder = {
      id: 'ord_v16_done',
      jobId: 'job_v16_1',
      jobNumber: 107,
      storeId: 'store_voltpro',
      storeName: 'VoltPro Elektrik Mərkəzi',
      workerId: 'usr_worker_1',
      workerName: 'Seferovseid25',
      employerName: 'Cmlkrmv',
      itemsSummary: 'Kabel və avtomat dəsti',
      totalAmount: 42,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      status: 'delivered',
      workerConfirmed: true,
      messages: [],
      createdAtIso: '2026-12-10T10:00:00.000Z',
      workerReceivedAtIso: '2026-12-10T11:00:00.000Z',
    };

    const handedOverCallout: CourierCallout = {
      id: 'call_v16_done',
      storeId: 'store_voltpro',
      storeName: 'VoltPro Elektrik Mərkəzi',
      storeAddress: 'Nərimanov r., Təbriz küç. 68',
      storeCoords: { lat: 40.4093, lng: 49.8671 },
      courierName: 'Rəşad Kuryer',
      courierPlate: '99-WL-107',
      courierQrCode: 'WL-KRY-4D94A707',
      courierCoords: { lat: 40.4093, lng: 49.8671 },
      status: 'arrived',
      handoverStage: 'handed_over',
      createdAtIso: '2026-12-10T09:00:00.000Z',
      handedOverAtIso: '2026-12-10T09:30:00.000Z',
    };

    const completedJob: JobListing = {
      id: 'job_v16_done',
      jobNumber: 204,
      professionId: 'electrician',
      title: 'Şit montajı',
      exactAddressNote: 'Bakı, Yasamal',
      approxCoords: { lat: 40.4, lng: 49.85 },
      exactCoords: { lat: 40.4, lng: 49.85 },
      price: 80,
      currencySymbol: '₼',
      paymentMethod: 'cash',
      urgent: false,
      status: 'completed',
      employerId: 'usr_emp_1',
      employerName: 'Cmlkrmv',
      employerMaskedProxy: 'WL-EMP-0001',
      handoverPin: '4821',
      selectedWorkerId: 'usr_worker_1',
      reservations: [],
      createdAtIso: '2026-12-10T08:00:00.000Z',
      completedAtIso: '2026-12-10T12:00:00.000Z',
    };

    const onChangeSubView = vi.fn();

    // 1) Delivery Menu hub must NOT show inline notifications or inline history list
    const { rerender } = render(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={onChangeSubView}
          activePortal="delivery"
          jobs={[completedJob]}
          orders={[deliveredOrder]}
          callouts={[handedOverCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    expect(screen.queryByTestId('courier-menu-notifications')).not.toBeInTheDocument();
    expect(screen.queryByTestId('courier-menu-history-list')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('menu-history-card'));
    expect(onChangeSubView).toHaveBeenCalledWith('history');

    // 2) History subView displays completed delivery & QR handover records cleanly
    rerender(
      <Wrapper>
        <MenuScreen
          subView="history"
          onChangeSubView={onChangeSubView}
          activePortal="delivery"
          jobs={[completedJob]}
          orders={[deliveredOrder]}
          callouts={[handedOverCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    expect(screen.getByTestId('menu-history-view')).toBeInTheDocument();
    expect(screen.getByTestId('history-delivery-list')).toBeInTheDocument();
    expect(screen.getByText(/WL-KRY-4D94A707/)).toBeInTheDocument();
    expect(screen.getByText(/#107 · VoltPro Elektrik Mərkəzi → Seferovseid25/)).toBeInTheDocument();

    // 3) Notifications section receives completed delivery and QR handover notifications for courier
    const deliveryNotifs = buildWorkLifeNotifications({
      jobs: [completedJob],
      marketOrders: [deliveredOrder],
      callouts: [handedOverCallout],
      wallet: loadWallet(),
      activePortal: 'delivery',
    });
    expect(deliveryNotifs.some((n) => n.id === 'notif-courier-delivered-ord_v16_done')).toBe(true);
    expect(deliveryNotifs.some((n) => n.id === 'notif-call-handover-call_v16_done')).toBe(true);
  });

  it('keeps mapHeading rock-steady (zero left-right oscillation) when stationary and only rotates map on real GPS travel', () => {
    vi.useFakeTimers();
    const prevBridge = window.WorkLifeNativeBridge;
    window.WorkLifeNativeBridge = {
      ...(prevBridge ?? {}),
      getDeviceHeading: () => 90,
    };

    try {
      const { result } = renderHook(() => useLiveHeading());
      expect(result.current.mapHeading).toBe(0);
      expect(result.current.arrowHeading).toBe(90);

      // Simulate indoor magnetometer bouncing + conflicting browser deviceorientation alpha=0
      const noisyReadings = [105, 80, 112, 78, 108, 82];
      for (const deg of noisyReadings) {
        vi.advanceTimersByTime(250);
        act(() => {
          window.__worklifeOnNativeHeading?.(deg);
          window.dispatchEvent(new Event('deviceorientation'));
        });
      }

      // Map MUST NOT oscillate left/right while stationary
      expect(result.current.mapHeading).toBe(0);

      // Real GPS movement at 5 m/s heading 145° smoothly rotates both map and arrow Waze-style
      vi.advanceTimersByTime(300);
      act(() => {
        result.current.reportGpsMotion(145, 5.0);
      });
      expect(result.current.mapHeading).toBeCloseTo(145, 0);
    } finally {
      window.WorkLifeNativeBridge = prevBridge;
      vi.useRealTimers();
    }
  });

  it('rejects coarse indoor GPS/Network ping-pong jumps while accepting real outdoor movement', () => {
    const base = { lat: 40.4093, lng: 49.8671 };
    const now = 1_700_000_000_000;

    // 1) Coarse Network fix (75m accuracy) 60m to the right shortly after a fine 10m GPS fix -> REJECTED
    const coarseJump = { lat: 40.4093, lng: 49.8678 };
    expect(
      shouldAcceptLocationUpdate({
        prevCoords: base,
        nextCoords: coarseJump,
        prevAccuracyM: 10,
        prevTimestampMs: now - 3000,
        nextAccuracyM: 75,
        nowMs: now,
        hasInitialCenter: true,
      })
    ).toBe(false);

    // 2) Indoor 18m drift inside a 45m accuracy circle -> REJECTED
    const indoorDrift = { lat: 40.4093, lng: 49.8673 };
    expect(
      shouldAcceptLocationUpdate({
        prevCoords: base,
        nextCoords: indoorDrift,
        prevAccuracyM: 45,
        prevTimestampMs: now - 4000,
        nextAccuracyM: 45,
        nowMs: now,
        hasInitialCenter: true,
      })
    ).toBe(false);

    // 3) Genuine 25m outdoor movement East with fine 10m GPS accuracy -> ACCEPTED + ~90° East bearing
    const realMoveEast = { lat: 40.4093, lng: 49.8674 };
    expect(
      shouldAcceptLocationUpdate({
        prevCoords: base,
        nextCoords: realMoveEast,
        prevAccuracyM: 10,
        prevTimestampMs: now - 4000,
        nextAccuracyM: 10,
        nowMs: now,
        hasInitialCenter: true,
      })
    ).toBe(true);
    expect(computeTravelBearingDeg(base, realMoveEast)).toBeCloseTo(90, 0);
  });
});
