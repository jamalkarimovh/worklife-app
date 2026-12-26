import { createRef, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import type { PublicUserAccount } from '../../core/security.ts';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { AdminInspectorModal } from '../../modules/admin/AdminInspectorModal.tsx';
import { MapCanvas } from '../../modules/map/components/MapCanvas.tsx';
import { PersonalDetailsForm } from '../../modules/menu/profile/PersonalDetailsForm.tsx';
import { ProfileHeaderCard } from '../../modules/menu/profile/ProfileHeaderCard.tsx';
import {
  buildGoogleMapsDeepLink,
  buildGoogleMapsNativeUri,
} from '../../services/mobilityService.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

const sampleAccount: PublicUserAccount = {
  uid: 'usr_v33_test',
  userIdCode: '33445566',
  displayName: 'Kamran Əliyev',
  avatarUrl: '',
  rating: 4.8,
  completedJobs: 7,
  verified: true,
  accountType: 'individual',
  accountStatus: 'active',
  countryCode: 'AZ',
  activePortal: 'employer',
  ownedPortals: ['employer'],
  subscriptionTier: 'standart',
  createdAtIso: '2026-12-01T10:00:00.000Z',
};

describe('WorkLife v33 features', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('displays WhatsApp Business in ProfileHeaderCard, PersonalDetailsForm readonly & edit, and AdminInspectorModal', () => {
    const onSave = vi.fn().mockReturnValue({ ok: true });

    render(
      <Wrapper>
        <ProfileHeaderCard
          account={sampleAccount}
          activePortal="employer"
          maskedPhone="+994 50 XXX XX XX"
          contactPhone="+994 50 111 22 33"
          whatsappPhone="+994 55 444 55 66"
          whatsappBusinessPhone="+994 70 777 88 99"
          email="kamran@worklife.az"
          copiedId={false}
          onOpenAvatarModal={vi.fn()}
          onCopyIdCode={vi.fn()}
        />
        <PersonalDetailsForm
          account={sampleAccount}
          activePortal="employer"
          contactPhone="+994 50 111 22 33"
          whatsappPhone="+994 55 444 55 66"
          whatsappBusinessPhone="+994 70 777 88 99"
          email="kamran@worklife.az"
          onShowToast={vi.fn()}
          onSave={onSave}
        />
        <AdminInspectorModal
          target={{
            kind: 'user',
            user: {
              uid: sampleAccount.uid,
              userIdCode: sampleAccount.userIdCode ?? '33445566',
              displayName: sampleAccount.displayName,
              phone: '+994 50 111 22 33',
              whatsappNumber: '+994 55 444 55 66',
              whatsappBusinessNumber: '+994 70 777 88 99',
              email: 'kamran@worklife.az',
              activePortal: 'employer',
              updatedAtIso: '2026-12-20T10:00:00.000Z',
            },
          }}
          actorUid="usr_super"
          actorAccountType="super_admin"
          canManageUsers
          canDeleteUsers
          canViewChats
          canSendLetters
          jobs={[]}
          orders={[]}
          receipts={[]}
          transactions={[]}
          reviews={[]}
          missingReceipts={[]}
          onComposeLetterToUser={vi.fn()}
          onRefresh={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    expect(screen.getByTestId('profile-card-whatsapp-business')).toHaveTextContent(
      '+994 70 777 88 99'
    );
    expect(screen.getByTestId('profile-readonly-whatsapp-business')).toHaveTextContent(
      '+994 70 777 88 99'
    );
    expect(screen.getByTestId('admin-inspector-whatsapp-business')).toHaveTextContent(
      '+994 70 777 88 99'
    );

    fireEvent.click(screen.getByTestId('personal-details-edit-btn'));
    fireEvent.change(screen.getByTestId('prof-wa-business-operator'), {
      target: { value: '055' },
    });
    fireEvent.change(screen.getByTestId('prof-wa-business-input'), {
      target: { value: '1234567' },
    });
    fireEvent.click(screen.getByTestId('personal-details-save-btn'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        whatsappBusiness: '+994 55 123 45 67',
      })
    );
  });

  it('renders Waze & Google Maps launch buttons and in-app mode switcher on MapCanvas', () => {
    const dest = { lat: 40.3777, lng: 49.8515 };
    expect(buildGoogleMapsDeepLink(dest)).toContain('google.com/maps/dir/?api=1');
    expect(buildGoogleMapsDeepLink(dest)).toContain('40.37770,49.85150');
    expect(buildGoogleMapsNativeUri(dest)).toBe('google.navigation:q=40.37770,49.85150');

    function MapHarness() {
      const [mode, setMode] = useState<'google' | 'waze'>('google');
      const mapElRef = createRef<HTMLDivElement>();
      return (
        <MapCanvas
          mapElRef={mapElRef}
          theme="dark"
          mapViewMode={mode}
          onChangeMapViewMode={setMode}
          externalNavTarget={dest}
          pickingBoltLocation={false}
          onZoomIn={vi.fn()}
          onZoomOut={vi.fn()}
          onRecenter={vi.fn()}
        />
      );
    }

    render(
      <Wrapper>
        <MapHarness />
      </Wrapper>
    );

    const container = screen.getByTestId('map-canvas-container');
    expect(container).toHaveAttribute('data-map-view-mode', 'google');

    // External Waze/Google Maps buttons were removed; sliding Google/Waze switch sits at the very top
    expect(screen.queryByTestId('map-open-waze-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('map-open-gmaps-btn')).not.toBeInTheDocument();
    const switcher = screen.getByTestId('map-engine-switcher');
    expect(switcher.className).toContain('top-2.5');

    fireEvent.click(screen.getByTestId('map-view-waze-btn'));
    expect(container).toHaveAttribute('data-map-view-mode', 'waze');
    expect(container.className).toContain('wl-map-waze-mode');

    fireEvent.click(screen.getByTestId('map-view-google-btn'));
    expect(container).toHaveAttribute('data-map-view-mode', 'google');
  });

  it('renders categorized left vertical sidebar in AdminDashboardModal and switches tabs cleanly', () => {
    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    const sidebar = screen.getByTestId('admin-left-sidebar');
    expect(sidebar).toBeInTheDocument();
    expect(screen.getByTestId('admin-sidebar-group-core')).toBeInTheDocument();
    expect(screen.getByTestId('admin-sidebar-group-ops')).toBeInTheDocument();
    expect(screen.getByTestId('admin-sidebar-group-system')).toBeInTheDocument();
    expect(screen.getByTestId('admin-bottom-nav')).toBeInTheDocument();

    expect(sidebar.className).toContain('w-[70px]');
    fireEvent.click(screen.getByTestId('admin-sidebar-toggle'));
    expect(sidebar.className).toContain('w-[144px]');

    fireEvent.click(screen.getByTestId('admin-tab-users'));
    expect(screen.getByTestId('admin-dynamic-header-title')).toHaveTextContent(
      'İstifadəçilər, Ustalar & Kuryerlər'
    );

    fireEvent.click(screen.getByTestId('admin-tab-overview'));
    expect(screen.getByTestId('admin-dynamic-header-title')).toHaveTextContent(
      'Əsas İcmal · Canlı Nəzarət'
    );
  });
});
