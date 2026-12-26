import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BottomNav } from '../../components/layout/BottomNav.tsx';
import { TopBar } from '../../components/layout/TopBar.tsx';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { CreateJobWizard } from '../../modules/employer/components/CreateJobWizard.tsx';
import { AccountScreen } from '../../modules/menu/AccountHubScreen.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { PersonalDetailsForm, parseAzPhoneParts, composeAzPhone } from '../../modules/menu/profile/PersonalDetailsForm.tsx';
import { ProfileHeaderCard } from '../../modules/menu/profile/ProfileHeaderCard.tsx';
import { ProfileScreen } from '../../modules/menu/profile/ProfileScreen.tsx';
import { loadWallet } from '../../services/worklifeStore.ts';
import type { PublicUserAccount } from '../../core/security.ts';

function wrap(ui: React.ReactNode, portal: 'employer' | 'worker' | 'market' | 'delivery' = 'employer') {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId={`v14_test_${portal}`} defaultPresetPortal={portal}>
          {ui}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

const SAMPLE_ACCOUNT: PublicUserAccount = {
  uid: 'usr_v14_1',
  userIdCode: 'WL-884422',
  displayName: 'Jamal Karimov',
  accountType: 'individual',
  activePortal: 'employer',
  ownedPortals: ['employer', 'worker'],
  countryCode: 'AZ',
  rating: 4.9,
  completedJobs: 12,
  verified: true,
  accountStatus: 'active',
  subscriptionTier: 'standart',
  cityAddress: 'Sumqayıt',
  workerBio: 'H. Z. Tağıyev',
  workerExperienceYears: '6 il',
  createdAtIso: new Date().toISOString(),
};

describe('WorkLife v14 — 12 Approved UI & Feature Fixes', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('#1, #2, #3: TopBar has Notifications beside Messages; BottomNav has only 4 buttons without Notifications or Messages', () => {
    const onOpenNotifs = vi.fn();
    const onOpenChat = vi.fn();
    const { unmount } = render(
      wrap(
        <TopBar
          pendingReservationsCount={0}
          unreadNotificationsCount={3}
          unreadChatCount={5}
          onOpenNotifications={onOpenNotifs}
          onOpenChat={onOpenChat}
          onRefresh={vi.fn()}
          onBack={vi.fn()}
        />
      )
    );

    const notifBtn = screen.getByTestId('topbar-notifications-btn');
    const chatBtn = screen.getByTestId('topbar-chat-btn');
    expect(notifBtn).toBeInTheDocument();
    expect(chatBtn).toBeInTheDocument();
    expect(screen.getByTestId('topbar-notifications-badge')).toHaveTextContent('3');
    expect(screen.getByTestId('topbar-chat-badge')).toHaveTextContent('5');

    // Notifications button immediately precedes Messages button in the right action group
    expect(notifBtn.nextElementSibling).toBe(chatBtn);

    fireEvent.click(notifBtn);
    fireEvent.click(chatBtn);
    expect(onOpenNotifs).toHaveBeenCalledTimes(1);
    expect(onOpenChat).toHaveBeenCalledTimes(1);
    unmount();

    render(wrap(<BottomNav activeTab="home" onSelectTab={vi.fn()} menuBadgeCount={2} />));
    expect(screen.getByTestId('bottom-nav-home')).toBeInTheDocument();
    expect(screen.getByTestId('bottom-nav-map')).toBeInTheDocument();
    expect(screen.getByTestId('bottom-nav-menu')).toBeInTheDocument();
    expect(screen.getByTestId('bottom-nav-profile')).toBeInTheDocument();
    expect(screen.queryByTestId('bottom-nav-notifications')).not.toBeInTheDocument();
    expect(screen.queryByTestId('bottom-nav-messages')).not.toBeInTheDocument();
  });

  it('#4 & #5: CreateJobWizard shows + button after taking photo to add 2nd-4th photos and omits Urgent Job toggle', () => {
    const openDirectCamera = vi.fn();
    window.WorkLifeNativeBridge = { openDirectCamera };

    render(
      wrap(
        <CreateJobWizard
          inline
          currentCoords={{ lat: 40.4093, lng: 49.8671 }}
          defaultProfession="electrician"
          onClose={vi.fn()}
          onConfirmAndPublish={vi.fn()}
          onStartBoltMapPick={vi.fn()}
        />
      )
    );

    // #5: Urgent toggle is removed
    expect(screen.queryByTestId('create-job-urgent-btn')).not.toBeInTheDocument();

    // #4: After taking first photo via native bridge callback, '+' buttons appear to capture 2nd, 3rd, 4th photo
    fireEvent.click(screen.getByTestId('create-job-camera-btn'));
    expect(openDirectCamera).toHaveBeenCalledTimes(1);
    act(() => {
      window.__worklifeOnCameraPhoto?.('data:image/png;base64,AAA1');
    });

    expect(screen.getByTestId('create-job-camera-plus-btn')).toBeInTheDocument();
    expect(screen.getByTestId('create-job-add-more-photo-btn')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('create-job-add-more-photo-btn'));
    expect(openDirectCamera).toHaveBeenCalledTimes(2);
    act(() => {
      window.__worklifeOnCameraPhoto?.('data:image/png;base64,AAA2');
    });

    expect(screen.getByTestId('wizard-photo-preview-btn-0')).toBeInTheDocument();
    expect(screen.getByTestId('wizard-photo-preview-btn-1')).toBeInTheDocument();

    delete window.WorkLifeNativeBridge;
  });

  it('#6: Employer Menu omits Yeni iş elanı paylaş card while keeping published and in-progress jobs', () => {
    render(
      wrap(
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="employer"
          jobs={[]}
          orders={[]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />,
        'employer'
      )
    );

    expect(screen.queryByTestId('menu-employer-create-job-card')).not.toBeInTheDocument();
    expect(screen.getByTestId('menu-employer-published-jobs-card')).toBeInTheDocument();
    expect(screen.getByTestId('menu-employer-inprogress-card')).toBeInTheDocument();
  });

  it('#7, #8, #9: Account & Profile remove Personal Messages and Profillərim; Change Password lives inside Personal Details', () => {
    window.localStorage.setItem(
      'worklife_public_account_v14_test_worker_v3',
      JSON.stringify({ ...SAMPLE_ACCOUNT, activePortal: 'worker' })
    );
    window.localStorage.setItem(
      'worklife_private_pii_vault_v14_test_worker_v3',
      JSON.stringify({
        uid: SAMPLE_ACCOUNT.uid,
        phoneNumber: '+994 51 688 20 40',
        whatsappNumber: '+994 51 688 20 40',
        email: 'jamalkarimovh@gmail.com',
        maskedProxyCode: 'WL-USR-2040',
        updatedAtIso: new Date().toISOString(),
      })
    );

    const { unmount } = render(
      wrap(
        <AccountScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="worker"
          wallet={loadWallet()}
          onChangePortal={vi.fn()}
          onShowToast={vi.fn()}
        />,
        'worker'
      )
    );
    expect(screen.queryByTestId('account-menu-personal_messages')).not.toBeInTheDocument();
    unmount();

    render(
      wrap(
        <ProfileScreen
          activePortal="worker"
          onChangePortal={vi.fn()}
          onShowToast={vi.fn()}
        />,
        'worker'
      )
    );

    expect(screen.queryByTestId('profile-personal-messages-btn')).not.toBeInTheDocument();
    expect(screen.queryByText(/Profillərim/i)).not.toBeInTheDocument();

    const personalCard = screen.getByTestId('personal-details-card');
    const pwdCard = screen.getByTestId('profile-change-password-card');
    expect(personalCard.contains(pwdCard)).toBe(true);
  });

  it('#10 & #12: PersonalDetailsForm shows unified readonly rows for category+personal info, operator selector in edit mode, and saves on Bitir', () => {
    expect(parseAzPhoneParts('516882040')).toEqual({ operator: '051', localNumber: '6882040' });
    expect(composeAzPhone('055', '7654321')).toBe('+994 55 7654321');

    const onSave = vi.fn().mockReturnValue({ ok: true });
    render(
      wrap(
        <PersonalDetailsForm
          account={SAMPLE_ACCOUNT}
          activePortal="employer"
          contactPhone="516882040"
          whatsappPhone="+994516882040"
          email="jamalkarimovh@gmail.com"
          onShowToast={vi.fn()}
          onChangePassword={vi.fn().mockResolvedValue({ ok: true })}
          onSave={onSave}
        />,
        'employer'
      )
    );

    // #12: In readonly mode, category fields (Sumqayıt, H. Z. Tağıyev) appear in the same unified list (no open inputs)
    const readonlyList = screen.getByTestId('personal-details-readonly-list');
    expect(readonlyList).toHaveTextContent('Sumqayıt');
    expect(readonlyList).toHaveTextContent('H. Z. Tağıyev');
    expect(screen.queryByTestId('personal-details-edit-fields')).not.toBeInTheDocument();
    expect(screen.queryByTestId('personal-details-save-btn')).not.toBeInTheDocument();

    // Enter edit mode via Düzəliş et
    fireEvent.click(screen.getByTestId('personal-details-edit-btn'));
    expect(screen.getByTestId('personal-details-edit-fields')).toBeInTheDocument();

    // #10: Operator code selector is visible alongside phone input
    const opSelect = screen.getByTestId('prof-phone-operator') as HTMLSelectElement;
    expect(opSelect.value).toBe('051');
    fireEvent.change(opSelect, { target: { value: '070' } });
    fireEvent.change(screen.getByTestId('prof-phone-input'), { target: { value: '3334455' } });

    // Edit employer city field in the same unified form and click Bitir
    fireEvent.change(screen.getByLabelText('Şəhər / Ünvan'), { target: { value: 'Bakı, Nərimanov' } });
    fireEvent.click(screen.getByTestId('personal-details-edit-btn'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: '+994 70 3334455',
        cityAddress: 'Bakı, Nərimanov',
      })
    );
    expect(screen.getByTestId('personal-details-readonly-list')).toHaveTextContent('Bakı, Nərimanov');
  });

  it('#11: ProfileHeaderCard renders small WhatsApp icon and WhatsApp number between phone and Gmail', () => {
    render(
      wrap(
        <ProfileHeaderCard
          account={SAMPLE_ACCOUNT}
          activePortal="worker"
          contactPhone="+994 51 688 20 40"
          whatsappPhone="+994 55 111 22 33"
          maskedPhone="+994 ** *** 20 40"
          email="jamalkarimovh@gmail.com"
          copiedId={false}
          onOpenAvatarModal={vi.fn()}
          onCopyIdCode={vi.fn()}
        />,
        'worker'
      )
    );

    const phoneEl = screen.getByTestId('profile-card-phone');
    const waEl = screen.getByTestId('profile-card-whatsapp');
    const waBizEl = screen.getByTestId('profile-card-whatsapp-business');
    const emailEl = screen.getByTestId('profile-card-email');

    expect(screen.getByTestId('profile-card-whatsapp-icon')).toBeInTheDocument();
    expect(waEl).toHaveTextContent('+994 55 111 22 33');
    expect(phoneEl.nextElementSibling).toBe(waEl);
    expect(waEl.nextElementSibling).toBe(waBizEl);
    expect(waBizEl.nextElementSibling).toBe(emailEl);
  });
});
