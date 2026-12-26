import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import { MaterialOrdersTab } from '../../modules/market/components/MaterialOrdersTab.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import {
  createCourierCallout,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  getOrCreateCourierQrSession,
  loadCourierCallouts,
  loadMarketOrders,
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

describe('WorkLife v48 Upgrades (5 User Fixes)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Adds visible X close/delete button on ALL active/pending MaterialOrdersTab cards and dismisses cleanly', () => {
    const orders = createMaterialOrder({
      jobId: 'job_v48_106',
      jobNumber: 106,
      storeId: 'st_v48_1',
      storeName: 'VoltPro Elektrik Mərkəzi',
      workerName: 'Çinarə Nurumova',
      employerName: '*admin*',
      itemsSummary: 'Usta ilə ilkin əlaqə — material siyahısı hazırlanır',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'wrk_v48',
    });
    const activeOrd = orders[0];
    expect(activeOrd.status).toBe('requested');

    render(
      <Wrapper>
        <MaterialOrdersTab
          activePortal="market"
          isMarketOwner
          orders={orders}
          requestedOrders={orders}
          callouts={[]}
          standbyCourier={getOrCreateCourierQrSession()}
          marketLimitReached={false}
          onApproveOrder={vi.fn()}
          onRejectOrder={vi.fn()}
          onDispatchPickup={vi.fn()}
          onDispatchCourierDirect={vi.fn()}
          onOpenQrScanner={vi.fn()}
          onSendMessage={vi.fn()}
        />
      </Wrapper>
    );

    const dismissBtn = screen.getByTestId(`dismiss-material-order-${activeOrd.id}`);
    expect(dismissBtn).toBeInTheDocument();
    fireEvent.click(dismissBtn);
    expect(screen.queryByTestId(`dismiss-material-order-${activeOrd.id}`)).not.toBeInTheDocument();
  });

  it('2 & 3. Makes Aktiv Kuryer Çağırışları and İcra olunan işlər items clickable with clean Azerbaijani status labels', () => {
    const createdCalls = createCourierCallout({
      storeId: 'st_v48_c1',
      storeName: 'VoltPro Market',
      storeAddress: 'Bakı, Nərimanov',
      storeCoords: { lat: 40.402, lng: 49.87 },
      vehicleType: 'sedan',
    });
    const call = createdCalls[0];

    const createdOrders = createMaterialOrder({
      jobId: 'job_v48_o1',
      jobNumber: 206,
      storeId: 'st_v48_c1',
      storeName: 'VoltPro Market',
      workerName: 'Rəşad Usta',
      employerName: 'İşsahibi',
      itemsSummary: '10 ədəd kabel',
      totalAmount: 45,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'wrk_v48',
    });
    const ord = createdOrders[0];
    const onOpenOperations = vi.fn();

    // Hub: Aktiv Kuryer Çağırışları row clickable & no empty "()"
    const hub = render(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="market"
          jobs={[]}
          orders={loadMarketOrders()}
          callouts={loadCourierCallouts()}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onOpenOperations={onOpenOperations}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    const inflightBtn = screen.getByTestId(`market-menu-inflight-callout-btn-${call.id}`);
    expect(inflightBtn).toBeInTheDocument();
    expect(inflightBtn.textContent).not.toContain('()');
    expect(inflightBtn).toHaveTextContent('Kuryer axtarılır');
    fireEvent.click(inflightBtn);
    expect(onOpenOperations).toHaveBeenCalledWith({ focusCalloutId: call.id });
    hub.unmount();

    // Market in_progress_jobs items clickable
    onOpenOperations.mockClear();
    const mktInProg = render(
      <Wrapper>
        <MenuScreen
          subView="in_progress_jobs"
          onChangeSubView={vi.fn()}
          activePortal="market"
          jobs={[]}
          orders={loadMarketOrders()}
          callouts={loadCourierCallouts()}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onOpenOperations={onOpenOperations}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId(`market-inprogress-callout-${call.id}`));
    expect(onOpenOperations).toHaveBeenCalledWith({ focusCalloutId: call.id });
    fireEvent.click(screen.getByTestId(`market-inprogress-order-${ord.id}`));
    expect(onOpenOperations).toHaveBeenCalledWith({ focusOrderId: ord.id });
    mktInProg.unmount();

    // Courier in_progress_jobs items clickable
    dispatchMaterialOrderToCourier(ord.id, 'Kuryer Test', 'QR-V48');
    onOpenOperations.mockClear();
    const delInProg = render(
      <Wrapper>
        <MenuScreen
          subView="in_progress_jobs"
          onChangeSubView={vi.fn()}
          activePortal="delivery"
          jobs={[]}
          orders={loadMarketOrders()}
          callouts={loadCourierCallouts()}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onOpenOperations={onOpenOperations}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId(`courier-inprogress-callout-${call.id}`));
    expect(onOpenOperations).toHaveBeenCalledWith({ focusCalloutId: call.id });
    fireEvent.click(screen.getByTestId(`courier-inprogress-order-${ord.id}`));
    expect(onOpenOperations).toHaveBeenCalledWith({ focusOrderId: ord.id });
    delInProg.unmount();
  });

  it('4 & 5. Always displays Ortala button, supports smooth 1-finger touch drag without fighting user, and re-enables heading-up on Ortala', () => {
    render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v48_map_pan"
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

    const container = screen.getByTestId('map-canvas-container');
    const ortalaBtn = screen.getByTestId('map-recenter-pill');
    expect(ortalaBtn).toBeInTheDocument();
    expect(ortalaBtn).toHaveTextContent('Ortala');
    expect(container).toHaveAttribute('data-following-user', 'true');

    // Simulate 1-finger drag gesture on map canvas
    fireEvent.touchStart(container, { touches: [{ clientX: 180, clientY: 300 }] });
    fireEvent.touchMove(container, { touches: [{ clientX: 120, clientY: 260 }] });
    fireEvent.touchEnd(container, { touches: [] });

    expect(container).toHaveAttribute('data-following-user', 'false');

    // Clicking Ortala restores live follow + heading-up direction tracking
    fireEvent.click(ortalaBtn);
    expect(container).toHaveAttribute('data-following-user', 'true');
    expect(container).toHaveAttribute('data-waze-heading-up', 'true');
  });
});
