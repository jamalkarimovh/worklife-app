import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App.tsx';
import type { PublicUserAccount } from '../../core/security.ts';

function seedNativeAccount(overrides: Partial<PublicUserAccount> = {}) {
  const base: PublicUserAccount = {
    uid: 'usr_native_android_test01',
    userIdCode: '48291034',
    displayName: 'Test İstifadəçi',
    avatarUrl: '',
    vehicleBrand: '',
    vehicleColor: '',
    vehiclePlate: '',
    vehiclePhotoUrl: '',
    accountType: 'individual',
    accountStatus: 'active',
    verified: true,
    rating: 4.8,
    completedJobs: 3,
    activePortal: 'employer',
    ownedPortals: ['employer', 'market'],
    roleProfilesSyncedAtIso: new Date().toISOString(),
    subscriptionTier: 'standart',
    marketSubscriptionTier: 'standart',
    courierSubscriptionTier: 'standart',
    countryCode: 'AZ',
    createdAtIso: new Date().toISOString(),
    ...overrides,
  };
  window.localStorage.setItem('worklife_public_account_native_android_v3', JSON.stringify(base));
  window.localStorage.setItem(
    'worklife_private_pii_vault_native_android_v3',
    JSON.stringify({
      uid: base.uid,
      phoneNumber: '+994 50 123 45 67',
      whatsappNumber: '+994 50 123 45 67',
      email: 'test@example.com',
      maskedProxyCode: 'WL-USR-4567',
      updatedAtIso: new Date().toISOString(),
    })
  );
}

function getNavButton(pattern: RegExp) {
  const nav = screen.getByRole('navigation', { name: 'Main navigation' });
  return within(nav).getByRole('button', { name: pattern });
}

describe('Market section loading & stability regression suite', () => {
  const originalWidth = window.innerWidth;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });
    (window as unknown as { WorkLifeNativeBridge?: Record<string, unknown> }).WorkLifeNativeBridge =
      {};
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalWidth,
    });
    delete (window as unknown as { WorkLifeNativeBridge?: Record<string, unknown> })
      .WorkLifeNativeBridge;
  });

  it('strictly hides unowned Market portal for Employer-only users and loads Market for Employer+Market users', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    seedNativeAccount({
      activePortal: 'employer',
      ownedPortals: ['employer'],
    });

    const firstRender = render(<App />);
    expect(screen.getByTestId('home-portal-card-employer')).toBeInTheDocument();
    expect(screen.queryByTestId('home-portal-card-market')).not.toBeInTheDocument();
    expect(screen.queryByTestId('home-portal-card-worker')).not.toBeInTheDocument();
    firstRender.unmount();

    seedNativeAccount({
      activePortal: 'employer',
      ownedPortals: ['employer', 'market'],
    });

    render(<App />);

    const marketCard = await screen.findByTestId('home-portal-card-market');
    fireEvent.click(marketCard);

    await waitFor(() => {
      expect(screen.getByRole('tablist', { name: 'Market tabs' })).toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/Bölmə yüklənərkən xəta baş verdi/i)).not.toBeInTheDocument();
    expect(errSpy).not.toHaveBeenCalled();
  });

  it('navigates full Market flow: Home -> Market tabs -> Map -> Menu subviews -> Notifications -> Account', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    seedNativeAccount({ activePortal: 'employer', ownedPortals: ['employer', 'market'] });

    render(<App />);

    // First visit Map as employer, then return Home and enter Market
    fireEvent.click(getNavButton(/Xəritə|Map/i));
    fireEvent.click(getNavButton(/Əsas səhifə|Home/i));

    const marketCard = await screen.findByTestId('home-portal-card-market');
    fireEvent.click(marketCard);

    await waitFor(() => {
      expect(screen.getByRole('tablist', { name: 'Market tabs' })).toBeInTheDocument();
    });

    // Switch through active MarketModule owner tabs & verify Vitrin & Reklam is deactivated
    fireEvent.click(screen.getByRole('tab', { name: /Kuryerlər/i }));
    const disabledCatalogTab = screen.getByTestId('market-tab-catalog-disabled');
    expect(disabledCatalogTab).toBeDisabled();
    expect(disabledCatalogTab).toHaveTextContent(/Gələcəkdə aktiv ediləcək/i);
    fireEvent.click(screen.getByRole('tab', { name: /Sifarişlər/i }));

    // Open Map tab in Market portal
    fireEvent.click(getNavButton(/Xəritə|Map/i));
    await waitFor(() => {
      expect(screen.getByTestId('market-archive-btn')).toBeInTheDocument();
    });

    // Switch across simplified 2-button MarketMapView layer bar (Tələb -> Reklam)
    expect(screen.queryByRole('button', { name: /Kuryerlər \(/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tələb \(/i }));
    fireEvent.click(screen.getByRole('button', { name: /Reklam \(/i }));

    // Open Menu tab -> Market hub -> Personal Couriers -> Archive
    fireEvent.click(getNavButton(/Menyu|Menu/i));
    fireEvent.click(getNavButton(/Menyu|Menu/i));
    await waitFor(() => {
      expect(screen.getByTestId('menu-market-personal-couriers-card')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('menu-market-personal-couriers-card'));
    await waitFor(() => {
      expect(screen.getByTestId('menu-personal-couriers-view')).toBeInTheDocument();
    });

    fireEvent.click(getNavButton(/Menyu|Menu/i));
    fireEvent.click(await screen.findByTestId('menu-market-archive-card'));
    await waitFor(() => {
      expect(screen.getByText(/Market Tarixçə \/ Arxiv/i)).toBeInTheDocument();
    });

    // Switch to Notifications (via TopBar) & Account (via BottomNav)
    fireEvent.click(screen.getByTestId('topbar-notifications-btn'));
    fireEvent.click(getNavButton(/Hesab|Account/i));

    expect(screen.queryByText(/Bölmə yüklənərkən xəta baş verdi/i)).not.toBeInTheDocument();
    expect(errSpy).not.toHaveBeenCalled();
  });

  it('survives malformed/partial persisted market orders, callouts, and courier QR session without crashing', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    seedNativeAccount({ activePortal: 'market' });

    // Inject legacy/partial records missing nested fields
    window.localStorage.setItem(
      'worklife_active_courier_qr_v1',
      JSON.stringify({
        qrCode: 'WL-KRY-LEGACY01',
        immutableQrRegistryId: 'courier_primary',
        courierName: null,
        courierVehiclePlate: null,
        courierCoords: null,
      })
    );
    window.localStorage.setItem(
      'worklife_market_orders_v1',
      JSON.stringify([
        {
          id: 'mord_legacy_partial_1',
          jobId: 'job_1',
          jobNumber: 201,
          storeId: 'mkt_elektrik_1',
          storeName: 'VoltPro Elektrik Mərkəzi',
          workerName: undefined,
          workerRating: undefined,
          paymentMethod: undefined,
          itemsSummary: 'Kabel 3x2.5',
          totalAmount: 25,
          status: 'requested',
          createdAtIso: new Date().toISOString(),
          messages: undefined,
          jobCoords: { lat: 40.39, lng: 49.85 },
        },
      ])
    );
    window.localStorage.setItem(
      'worklife_courier_callouts_v1',
      JSON.stringify([
        {
          id: 'call_legacy_partial_1',
          storeId: 'mkt_elektrik_1',
          storeName: 'VoltPro Elektrik Mərkəzi',
          storeAddress: 'Bakı',
          courierName: null,
          courierPlate: null,
          courierRating: undefined,
          status: 'arrived',
          createdAtIso: new Date().toISOString(),
        },
      ])
    );
    window.localStorage.setItem(
      'worklife_personal_couriers_v1',
      JSON.stringify([
        {
          id: 'pc_legacy_1',
          ownerUid: 'usr_native_android_test01',
          courierName: 'Əli Kuryer',
          courierPlate: undefined,
          courierRating: undefined,
          courierQrCode: 'WL-KRY-9999',
          addedAtIso: new Date().toISOString(),
        },
      ])
    );

    render(<App />);

    // Open Market via Home
    fireEvent.click(await screen.findByTestId('home-portal-card-market'));
    await waitFor(() => {
      expect(screen.getByRole('tablist', { name: 'Market tabs' })).toBeInTheDocument();
    });
    expect(screen.queryByText(/Bölmə yüklənərkən xəta baş verdi/i)).not.toBeInTheDocument();

    // Open Market Map (triggers standbyCourier.courierCoords & mapIcons & worker order pin)
    fireEvent.click(getNavButton(/Xəritə|Map/i));
    await waitFor(() => {
      expect(screen.getByTestId('market-archive-btn')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Bölmə yüklənərkən xəta baş verdi/i)).not.toBeInTheDocument();

    // Open Menu hub (renders arrived callout + personal couriers)
    fireEvent.click(getNavButton(/Menyu|Menu/i));
    fireEvent.click(getNavButton(/Menyu|Menu/i));
    await waitFor(() => {
      expect(screen.getByTestId('menu-market-personal-couriers-card')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('menu-market-personal-couriers-card'));
    await waitFor(() => {
      expect(screen.getByTestId('menu-personal-couriers-view')).toBeInTheDocument();
    });

    expect(screen.queryByText(/Bölmə yüklənərkən xəta baş verdi/i)).not.toBeInTheDocument();
    expect(errSpy).not.toHaveBeenCalled();
  });
});
