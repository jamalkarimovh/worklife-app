import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { StandardAuthForm } from '../../modules/auth/components/StandardAuthForm.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import { PromoCreatorForm } from '../../modules/market/components/PromoCreatorForm.tsx';
import { PromotionsStrip } from '../../modules/market/components/PromotionsStrip.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { PersonalDetailsForm } from '../../modules/menu/profile/PersonalDetailsForm.tsx';
import { buildLocalRelayEnvelope } from '../../services/cloudSync.ts';
import {
  acknowledgeWorkerArrivalByEmployer,
  approveWorkerForJob,
  createJobListing,
  createMarketPromotion,
  loadJobs,
  loadMarketPromotions,
  loadRegisteredMarketStores,
  markWorkerArrivedAtJob,
  reserveJobByWorker,
  upsertRegisteredMarketStore,
} from '../../services/worklifeStore.ts';
import type { PublicUserAccount } from '../../core/security.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

const SAMPLE_TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function makeAccount(overrides: Partial<PublicUserAccount>): PublicUserAccount {
  return {
    uid: 'usr_v47_1',
    displayName: 'Test İstifadəçi',
    accountType: 'individual',
    accountStatus: 'active',
    verified: true,
    rating: 4.9,
    completedJobs: 12,
    activePortal: 'worker',
    ownedPortals: ['employer', 'worker'],
    subscriptionTier: 'standart',
    countryCode: 'AZ',
    createdAtIso: '2026-12-23T10:00:00.000Z',
    ...overrides,
  };
}

describe('WorkLife v47 Upgrades (5 User Requests)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Market registration supports multi-select product categories and shows them on Market profile', async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    const regView = render(
      <Wrapper>
        <StandardAuthForm
          isRegisterMode
          phonePrefix="+994"
          acceptedRules
          acceptedSecurity
          onChangeRules={vi.fn()}
          onChangeSecurity={vi.fn()}
          onOpenRulesModal={vi.fn()}
          onToggleMode={vi.fn()}
          onSubmit={onSubmit}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('register-category-market'));
    expect(screen.getByTestId('register-market-categories-section')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('register-market-cat-tikinti'));
    fireEvent.click(screen.getByTestId('register-market-cat-xirdavat'));
    fireEvent.click(screen.getByTestId('register-market-cat-hamam'));
    fireEvent.click(screen.getByTestId('register-market-cat-lustr'));
    fireEvent.click(screen.getByTestId('register-market-cat-elektrik'));

    fireEvent.change(screen.getByLabelText('Ad'), { target: { value: 'Ramin' } });
    fireEvent.change(screen.getByLabelText('Soyad'), { target: { value: 'Əliyev' } });
    fireEvent.change(screen.getByLabelText('Mobil nömrə'), { target: { value: '4445566' } });
    fireEvent.change(screen.getByLabelText(/Elektron poçt/i), {
      target: { value: 'ramin.market@worklife.az' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Min\. 8 simvol/i), {
      target: { value: 'Pass1234!' },
    });
    fireEvent.submit(screen.getByTestId('register-redesigned-form'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          portal: 'market',
          marketCategories: ['tikinti', 'xirdavat', 'hamam', 'lustr', 'elektrik'],
        })
      );
    });
    regView.unmount();

    render(
      <Wrapper>
        <PersonalDetailsForm
          account={makeAccount({
            activePortal: 'market',
            ownedPortals: ['employer', 'market'],
            marketName: 'Ramin İnşaat',
            marketCategories: ['tikinti', 'xirdavat', 'lustr'],
          })}
          activePortal="market"
          contactPhone="+994 50 444 55 66"
          whatsappPhone=""
          email="ramin.market@worklife.az"
          onShowToast={vi.fn()}
          onSave={() => ({ ok: true })}
        />
      </Wrapper>
    );

    const catBlock = screen.getByTestId('profile-readonly-market-categories');
    expect(catBlock).toHaveTextContent('Tikinti materialları');
    expect(catBlock).toHaveTextContent('1001 xırdavat');
    expect(catBlock).toHaveTextContent('Lüstr və işıqlandırma');
  });

  it('2. Market promo supports camera/gallery photo and detailed multi-line description', () => {
    const onCreate = vi.fn();
    const formView = render(
      <PromoCreatorForm storeName="Ramin İnşaat" onCreate={onCreate} onCancel={vi.fn()} />
    );

    expect(screen.getByTestId('promo-camera-btn')).toBeInTheDocument();
    expect(screen.getByTestId('promo-camera-input')).toHaveAttribute('capture', 'environment');
    expect(screen.getByTestId('promo-gallery-btn')).toBeInTheDocument();

    const longDesc =
      'Türkiyə istehsalı 1-ci növ məhsul.\nÖlçü: 60x60 sm.\nTopdan və pərakəndə satış, 24 saat çatdırılma.';
    fireEvent.change(screen.getByTestId('promo-title-input'), {
      target: { value: 'Kafel və Metlax Kampaniyası' },
    });
    fireEvent.change(screen.getByTestId('promo-description-input'), {
      target: { value: longDesc },
    });
    fireEvent.click(screen.getByTestId('promo-submit-btn'));

    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Kafel və Metlax Kampaniyası',
        description: longDesc,
      })
    );
    formView.unmount();

    createMarketPromotion({
      storeId: 'st_promo_v47',
      storeName: 'Ramin İnşaat',
      title: 'Kafel və Metlax Kampaniyası',
      badgeText: '-15% Endirim',
      description: longDesc,
      photoDataUrl: SAMPLE_TINY_PNG,
      coords: { lat: 40.402, lng: 49.87 },
      address: 'Bakı, Nərimanov',
    });

    render(
      <PromotionsStrip
        promos={loadMarketPromotions()}
        isMarketOwner={false}
        onTogglePromo={vi.fn()}
        onDeletePromo={vi.fn()}
      />
    );
    expect(screen.getByText(/Türkiyə istehsalı 1-ci növ məhsul/i)).toBeInTheDocument();
    expect(screen.getByAltText('Kafel və Metlax Kampaniyası')).toBeInTheDocument();
  });

  it('3. Worker registration supports multi-select skills and displays them on Worker profile', async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    const regView = render(
      <Wrapper>
        <StandardAuthForm
          isRegisterMode
          phonePrefix="+994"
          acceptedRules
          acceptedSecurity
          onChangeRules={vi.fn()}
          onChangeSecurity={vi.fn()}
          onOpenRulesModal={vi.fn()}
          onToggleMode={vi.fn()}
          onSubmit={onSubmit}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('register-category-worker'));
    expect(screen.getByTestId('register-worker-skills-section')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('register-worker-skill-malyar'));
    fireEvent.click(screen.getByTestId('register-worker-skill-rengsaz'));
    fireEvent.click(screen.getByTestId('register-worker-skill-qapi_pencere_temiri'));
    fireEvent.click(screen.getByTestId('register-worker-skill-benna'));

    fireEvent.change(screen.getByLabelText('Ad'), { target: { value: 'Kamran' } });
    fireEvent.change(screen.getByLabelText('Soyad'), { target: { value: 'Həsənov' } });
    fireEvent.change(screen.getByLabelText('Mobil nömrə'), { target: { value: '3332211' } });
    fireEvent.change(screen.getByLabelText(/Elektron poçt/i), {
      target: { value: 'kamran.usta@worklife.az' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Min\. 8 simvol/i), {
      target: { value: 'Pass1234!' },
    });
    fireEvent.submit(screen.getByTestId('register-redesigned-form'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          portal: 'worker',
          workerSkills: ['malyar', 'rengsaz', 'qapi_pencere_temiri', 'benna'],
        })
      );
    });
    regView.unmount();

    render(
      <Wrapper>
        <PersonalDetailsForm
          account={makeAccount({
            activePortal: 'worker',
            workerSkills: ['malyar', 'rengsaz', 'qapi_pencere_temiri', 'benna'],
          })}
          activePortal="worker"
          contactPhone="+994 50 333 22 11"
          whatsappPhone=""
          email="kamran.usta@worklife.az"
          onShowToast={vi.fn()}
          onSave={() => ({ ok: true })}
        />
      </Wrapper>
    );

    const skillsBlock = screen.getByTestId('profile-readonly-worker-skills');
    expect(skillsBlock).toHaveTextContent('Malyar');
    expect(skillsBlock).toHaveTextContent('Rəngsaz');
    expect(skillsBlock).toHaveTextContent('Qapı-pəncərə təmiri');
    expect(skillsBlock).toHaveTextContent('Bənna');
  });

  it('4. Removes duplicate Mesajlar button from MenuScreen across all portals', () => {
    for (const portal of ['worker', 'employer', 'market', 'delivery'] as const) {
      const view = render(
        <Wrapper>
          <MenuScreen
            subView="hub"
            onChangeSubView={vi.fn()}
            activePortal={portal}
            jobs={[]}
            orders={[]}
            selectedProfession="all"
            openCountsByProfession={{}}
            onSelectProfession={vi.fn()}
            onOrdersChanged={vi.fn()}
            unreadChatCount={5}
            onOpenMessages={vi.fn()}
            onProceedToMap={vi.fn()}
            onShowToast={vi.fn()}
          />
        </Wrapper>
      );
      expect(screen.queryByTestId('menu-messages-btn')).not.toBeInTheDocument();
      view.unmount();
    }
  });

  it('5. Keeps registered markets permanently visible on Worker map even after arriving at address and syncs via relay + presence', () => {
    upsertRegisteredMarketStore({
      ownerUid: 'mkt_perm_1',
      name: 'Daimi Tikinti Market',
      address: 'Bakı, Gənclik m.',
      coords: { lat: 40.401, lng: 49.859 },
      categories: ['tikinti', 'xirdavat'],
    });

    // Also verify online presence fallback registers a market cleanly
    window.localStorage.setItem(
      'worklife_online_presence_v1',
      JSON.stringify({
        mkt_pres_2: {
          uid: 'mkt_pres_2',
          displayName: 'Canlı Market',
          marketName: 'Canlı Market 24',
          marketAddress: 'Bakı, 28 May',
          marketCoords: { lat: 40.38, lng: 49.849 },
          marketCategories: ['lustr', 'elektrik'],
          activePortal: 'market',
          ownedPortals: ['employer', 'market'],
          online: true,
          lastSeenAtMs: Date.now(),
        },
      })
    );

    const registered = loadRegisteredMarketStores();
    expect(registered.some((s) => s.name === 'Daimi Tikinti Market')).toBe(true);
    expect(registered.some((s) => s.name === 'Canlı Market 24')).toBe(true);

    const relay = buildLocalRelayEnvelope();
    expect(Array.isArray(relay.marketStores)).toBe(true);
    expect(relay.marketStores!.length).toBeGreaterThanOrEqual(1);

    const job = createJobListing({
      professionId: 'electrician',
      title: 'Elektrik xətti çəkilişi',
      exactAddressNote: 'Bakı, Nərimanov',
      exactCoords: { lat: 40.398, lng: 49.856 },
      price: 90,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_perm_1',
      employerName: 'İşsahibi',
    });
    reserveJobByWorker(job.id, {
      workerId: 'usr_guest',
      workerName: 'Test Usta',
      professionId: 'electrician',
      experienceYears: 4,
      rating: 4.8,
      completedJobs: 15,
      verified: true,
      etaMinutes: 8,
      contactPhone: '+994 XX XXX XX XX',
      email: 'usta@example.com',
      bio: 'Elektrik',
      maskedProxy: 'WL-PERM',
    });
    approveWorkerForJob(job.id, 'usr_guest', 'emp_perm_1');
    markWorkerArrivedAtJob(job.id, 'usr_guest');
    acknowledgeWorkerArrivalByEmployer(job.id, 'emp_perm_1');

    render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v47_perm_markets"
          activePortal="worker"
          viewMode="map"
          jobs={loadJobs()}
          selectedProfession="all"
          defaultPosition={{ lat: 40.398, lng: 49.856 }}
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
    expect(drawer).toHaveTextContent('Daimi Tikinti Market');
    expect(drawer).toHaveTextContent('Canlı Market 24');
    expect(drawer).toHaveTextContent('Tikinti materialları');
  });
});
