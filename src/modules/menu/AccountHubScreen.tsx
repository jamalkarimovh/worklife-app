import { useState } from 'react';
import {
  Building2,
  Calculator,
  Camera,
  ChevronRight,
  CreditCard,
  FileText,
  Gift,
  Headphones,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Settings,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { AccountWatermarkArt } from '../../components/desktop/DesktopCardIllustrations.tsx';
import { getDesktopInitials, isRealUploadedAvatar } from '../../components/desktop/desktopAvatar.ts';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { type WalletState } from '../../services/worklifeStore.ts';
import { AvatarBadge } from '../../shared/components/AvatarBadge.tsx';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import { PaymentsWalletModule } from '../payments/PaymentsWalletModule.tsx';
import { PersonalMessagesScreen } from './account/PersonalMessagesScreen.tsx';
import { PrivacyScreen } from './account/PrivacyScreen.tsx';
import { SettingsScreen } from './account/SettingsScreen.tsx';
import { SupportScreen } from './account/SupportScreen.tsx';
import { TaxCalculatorScreen } from './account/TaxCalculatorScreen.tsx';
import { ProfileScreen } from './profile/ProfileScreen.tsx';

export type AccountSubView =
  | 'hub'
  | 'profile'
  | 'personal_messages'
  | 'account_details'
  | 'tax_calculator'
  | 'receipts'
  | 'support'
  | 'settings'
  | 'privacy';

interface AccountScreenProps {
  subView: AccountSubView;
  onChangeSubView: (v: AccountSubView) => void;
  activePortal: PortalId;
  wallet: WalletState;
  onChangePortal: (portal: PortalId) => void;
  onReturnToAdminPanel?: () => void;
  onShowToast: (msg: string) => void;
}

export function AccountScreen({
  subView,
  onChangeSubView,
  activePortal,
  wallet,
  onChangePortal,
  onReturnToAdminPanel,
  onShowToast,
}: AccountScreenProps) {
  const { t, locale } = useI18n();
  const {
    account,
    contactPhone,
    whatsappBusinessPhone,
    email,
    maskedPhone,
    signOut,
    deleteAccount,
  } = useAuth();
  const [profileLaunchIntent, setProfileLaunchIntent] = useState<'default' | 'edit' | 'avatar'>('default');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const openProfileWith = (intent: 'default' | 'edit' | 'avatar') => {
    setProfileLaunchIntent(intent);
    onChangeSubView('profile');
  };
  const rawPhone = (contactPhone || maskedPhone || '').trim();
  const rawWaBiz = (whatsappBusinessPhone || '').trim();
  const summaryPhone = rawPhone.includes('@') ? '' : rawPhone;
  const summaryWaBiz = rawWaBiz.includes('@') ? '' : rawWaBiz;
  const summaryEmail = (email || '').includes('@')
    ? email
    : rawPhone.includes('@')
      ? rawPhone
      : '';

  const renderSubViewBackBar = (title: string) => (
    <div className="px-4 pt-3 lg:px-6 lg:pt-4 flex items-start justify-between gap-2">
      <div className="space-y-1.5 min-w-0">
        <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="!min-w-0 !min-h-0 hover:text-teal-500 cursor-pointer"
          >
            {t('nav.account')}
          </button>
          <span className="text-slate-400 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 truncate">{title}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setProfileLaunchIntent('default');
            onChangeSubView('hub');
          }}
          className="!min-w-0 !min-h-7 text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          {t('acc.backToHub')}
        </button>
      </div>
      <SectionCloseButton
        testId={`account-subview-close-${subView}`}
        label={`${title} bölməsini bağla`}
        onClick={() => {
          setProfileLaunchIntent('default');
          onChangeSubView('hub');
        }}
      />
    </div>
  );

  if (subView === 'profile') {
    return (
      <div className="space-y-1 lg:px-2">
        {renderSubViewBackBar(t('acc.profile'))}
        <ProfileScreen
          key={`profile-intent-${profileLaunchIntent}`}
          activePortal={activePortal}
          onChangePortal={onChangePortal}
          onReturnToAdminPanel={onReturnToAdminPanel}
          onShowToast={onShowToast}
          initialEditPersonal={profileLaunchIntent === 'edit'}
          initialOpenAvatar={profileLaunchIntent === 'avatar'}
        />
      </div>
    );
  }

  if (subView === 'personal_messages') {
    return (
      <div className="space-y-1 lg:px-2">
        <div className="flex justify-end px-4 pt-3 lg:px-6">
          <SectionCloseButton
            testId="account-subview-close-personal_messages"
            label="Mesajlar bölməsini bağla"
            onClick={() => onChangeSubView('hub')}
          />
        </div>
        <PersonalMessagesScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />
      </div>
    );
  }

  if (subView === 'account_details') {
    return (
      <div className="space-y-1 lg:px-2">
        {renderSubViewBackBar(t('acc.account'))}
        <PaymentsWalletModule
          wallet={wallet}
          userIdCode={account?.userIdCode}
          userUid={account?.uid}
          userName={account?.displayName}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  if (subView === 'tax_calculator') {
    const taxTitle =
      locale === 'en'
        ? 'Tax & DSMF (2026)'
        : locale === 'ru'
          ? 'Налоги и DSMF (2026)'
          : locale === 'tr'
            ? 'Vergi & DSMF (2026)'
            : 'Vergi & DSMF (2026)';
    return (
      <div className="space-y-1 lg:px-2">
        {renderSubViewBackBar(taxTitle)}
        <TaxCalculatorScreen />
      </div>
    );
  }

  if (subView === 'support') {
    return (
      <div className="space-y-1 lg:px-2">
        <div className="flex items-center justify-between gap-2 px-4 lg:px-6 pt-3 lg:pt-4">
          <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <button type="button" onClick={() => onChangeSubView('hub')} className="!min-w-0 !min-h-0 hover:text-teal-500 cursor-pointer">
              {t('nav.account')}
            </button>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="text-slate-700 dark:text-slate-200">{t('acc.support')}</span>
          </div>
          <div className="ml-auto">
            <SectionCloseButton
              testId="account-subview-close-support"
              label="Dəstək bölməsini bağla"
              onClick={() => onChangeSubView('hub')}
            />
          </div>
        </div>
        <SupportScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />
      </div>
    );
  }

  if (subView === 'settings') {
    return (
      <div className="space-y-1 lg:px-2">
        <div className="flex items-center justify-between gap-2 px-4 lg:px-6 pt-3 lg:pt-4">
          <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <button type="button" onClick={() => onChangeSubView('hub')} className="!min-w-0 !min-h-0 hover:text-teal-500 cursor-pointer">
              {t('nav.account')}
            </button>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="text-slate-700 dark:text-slate-200">{t('acc.settings')}</span>
          </div>
          <div className="ml-auto">
            <SectionCloseButton
              testId="account-subview-close-settings"
              label="Ayarlar bölməsini bağla"
              onClick={() => onChangeSubView('hub')}
            />
          </div>
        </div>
        <SettingsScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />
      </div>
    );
  }

  if (subView === 'privacy') {
    return (
      <div className="space-y-1 lg:px-2">
        <div className="flex items-center justify-between gap-2 px-4 lg:px-6 pt-3 lg:pt-4">
          <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <button type="button" onClick={() => onChangeSubView('hub')} className="!min-w-0 !min-h-0 hover:text-teal-500 cursor-pointer">
              {t('nav.account')}
            </button>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="text-slate-700 dark:text-slate-200">{t('acc.privacy')}</span>
          </div>
          <div className="ml-auto">
            <SectionCloseButton
              testId="account-subview-close-privacy"
              label="Məxfilik bölməsini bağla"
              onClick={() => onChangeSubView('hub')}
            />
          </div>
        </div>
        <PrivacyScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />
      </div>
    );
  }

  const comingSoonLabel =
    locale === 'en'
      ? 'Available in the future'
      : locale === 'ru'
        ? 'Будет доступно в будущем'
        : locale === 'tr'
          ? 'Gelecekte mümkün olacak'
          : 'Gələcəkdə mümkün olacaq';

  if (subView === 'receipts') {
    return (
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            {t('acc.backToHub')}
          </button>
          <SectionCloseButton
            testId="account-subview-close-receipts"
            label="Çeklər və Qaimələr bölməsini bağla"
            onClick={() => onChangeSubView('hub')}
          />
        </div>
        <div
          data-testid="account-receipts-locked-view"
          className="rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-300/70 dark:border-amber-700/60 p-6 text-center space-y-2"
        >
          <Lock className="w-6 h-6 text-amber-600 dark:text-amber-300 mx-auto" />
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            Çeklər və Qaimələr
          </p>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            {comingSoonLabel}
          </p>
        </div>
      </div>
    );
  }

  const menuItems: Array<{
    id: Exclude<AccountSubView, 'hub'>;
    label: string;
    icon: typeof UserRound;
    tone: string;
    locked?: boolean;
  }> = [
    {
      id: 'profile',
      label: t('acc.profile'),
      icon: UserRound,
      tone: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300',
    },
    {
      id: 'account_details',
      label: t('acc.account'),
      icon: CreditCard,
      tone: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
    },
    {
      id: 'tax_calculator',
      label:
        locale === 'en'
          ? 'Tax & DSMF (2026)'
          : locale === 'ru'
            ? 'Налоги и DSMF (2026)'
            : 'Vergi & DSMF (2026)',
      icon: Calculator,
      tone: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    },
    {
      id: 'support',
      label: t('acc.support'),
      icon: Headphones,
      tone: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
    },
    {
      id: 'settings',
      label: t('acc.settings'),
      icon: Settings,
      tone: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
    },
    {
      id: 'privacy',
      label: t('acc.privacy'),
      icon: Lock,
      tone: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    },
    {
      id: 'receipts',
      label: 'Çeklər və Qaimələr',
      icon: FileText,
      tone: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
      locked: true,
    },
  ];

  const portalLabels: Record<PortalId, string> = {
    employer: 'İşsahibi',
    worker: 'Usta',
    market: 'Market',
    delivery: 'Kuryer',
    company: 'Şirkət',
  };
  const futureBadgeText =
    locale === 'en' ? 'Future' : locale === 'ru' ? 'Скоро' : locale === 'tr' ? 'Gelecekte' : 'Future';
  const accountDisplayPhone = summaryPhone || '+994 XX XXX XX XX';
  const accountDisplayEmail = summaryEmail || 'Qeyd edilməyib';
  const accountCityLabel = (account?.cityAddress || account?.marketAddress || '').trim();
  const accountBioNote = (account?.workerBio || '').trim();
  const hasRealHeroAvatar = isRealUploadedAvatar(account?.avatarUrl);

  return (
    <div className="p-4 lg:p-7 xl:p-8 space-y-4 lg:space-y-5">
      {/* Desktop Breadcrumb & Heading */}
      {account && (
        <div className="hidden md:block space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{locale === 'en' ? 'Home' : locale === 'ru' ? 'Главная' : locale === 'tr' ? 'Ana sayfa' : 'Əsas səhifə'}</span>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="text-slate-700 dark:text-slate-200">{t('nav.account')}</span>
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <UserRound className="w-6 h-6 text-slate-500 dark:text-slate-400" />
            <span>Hesab və Şəxsi Məlumatlar</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Hesabınızın tənzimlənməsi, əlaqə vasitələri və şəxsi məlumatların idarə edilməsi.
          </p>
        </div>
      )}

      {/* Mobile Compact Profile Summary (preserved untouched) */}
      {account && (
        <div className="md:hidden p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <AvatarBadge
            name={account.displayName}
            avatarUrl={account.avatarUrl}
            verified={account.verified}
            sizeClassName="w-11 h-11 rounded-full"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1">
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {account.displayName}
              </p>
              {account.verified && <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />}
            </div>
            <div className="flex flex-col gap-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-mono truncate">
                <Phone className="w-3 h-3 shrink-0" />
                <span>{summaryPhone || 'Mobil nömrə qeyd edilməyib'}</span>
              </span>
              {summaryWaBiz && (
                <span
                  data-testid="account-hub-whatsapp-business"
                  className="inline-flex items-center gap-1 font-mono truncate text-teal-700 dark:text-teal-300"
                >
                  <span className="font-sans font-bold text-[10px]">WA Business:</span>
                  <span>{summaryWaBiz}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 truncate">
                <Mail className="w-3 h-3 shrink-0 text-teal-600 dark:text-teal-400" />
                <span className="truncate">{summaryEmail || 'Gmail qeyd edilməyib'}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Profile Hero Banner (Reference Image #4) */}
      {account && (
        <div
          data-testid="desktop-account-hero-card"
          className="hidden md:flex flex-wrap xl:flex-nowrap items-center justify-between gap-5 p-5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0 mb-1.5">
              {hasRealHeroAvatar ? (
                <AvatarBadge
                  name={account.displayName}
                  avatarUrl={account.avatarUrl}
                  verified={account.verified}
                  sizeClassName="w-16 h-16 rounded-full"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-[#1E2A3D] border-2 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-display text-xl font-extrabold flex items-center justify-center">
                  {getDesktopInitials(account.displayName)}
                </div>
              )}
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-extrabold whitespace-nowrap border border-white dark:border-[#111A2B]">
                ● Aktiv
              </span>
              <button
                type="button"
                aria-label="Profil şəklini dəyiş"
                onClick={() => openProfileWith('avatar')}
                className="!min-w-7 !min-h-7 w-7 h-7 rounded-full bg-slate-100 dark:bg-[#1C283B] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center absolute -top-1 -right-1 cursor-pointer hover:border-teal-400"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white truncate">
                  {account.displayName}
                </p>
                {account.verified && <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />}
              </div>
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                {account.userIdCode && (
                  <span className="font-mono font-semibold">ID: {account.userIdCode}</span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-500/35 text-teal-700 dark:text-teal-300 text-[10.5px] font-extrabold">
                  {portalLabels[activePortal]}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Profil Şəkli (Məcburi) • Bütün rollarda görünür
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  data-testid="desktop-account-change-avatar-btn"
                  onClick={() => openProfileWith('avatar')}
                  className="!min-h-8 h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Dəyiş</span>
                </button>
                <button
                  type="button"
                  data-testid="desktop-account-edit-btn"
                  onClick={() => openProfileWith('edit')}
                  className="!min-h-8 h-8 px-3 rounded-lg bg-slate-100 dark:bg-[#192438] hover:bg-slate-200 dark:hover:bg-[#22314A] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Düzəliş et</span>
                </button>
                <button
                  type="button"
                  data-testid="desktop-account-signout-btn"
                  onClick={() => void signOut()}
                  className="!min-h-8 h-8 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 border border-rose-300 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Hesabdan Çıxış</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 w-full xl:w-auto xl:min-w-[430px]">
            <div className="relative overflow-hidden p-3.5 rounded-xl bg-slate-50 dark:bg-[#152034] border border-slate-200 dark:border-slate-800/90 min-h-[86px] flex flex-col justify-center">
              <div className="absolute right-1 bottom-0 z-0">
                <AccountWatermarkArt kind="completed" />
              </div>
              <p className="relative z-10 font-display text-xl font-extrabold text-slate-900 dark:text-white">
                {account.completedJobs ?? 0}
              </p>
              <p className="relative z-10 text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                Tamamlanmış iş
              </p>
            </div>

            <div
              data-testid="desktop-account-package-locked"
              className="relative overflow-hidden p-3.5 rounded-xl bg-slate-50 dark:bg-[#152034] border border-slate-200 dark:border-slate-800/90 min-h-[86px] flex flex-col justify-center"
            >
              <div className="absolute right-1 bottom-0 z-0">
                <AccountWatermarkArt kind="package" />
              </div>
              <p className="relative z-10 font-display text-base font-extrabold text-slate-900 dark:text-white">
                Paket
              </p>
              <p className="relative z-10 text-[10.5px] text-slate-500 dark:text-slate-400 font-semibold">
                Gələcəkdə aktiv olacaq
              </p>
              <span className="relative z-10 mt-1.5 w-fit px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/35 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" />
                <span>{futureBadgeText}</span>
              </span>
            </div>

            <div className="relative overflow-hidden p-3.5 rounded-xl bg-emerald-50 dark:bg-[#112627] dark:bg-gradient-to-br dark:from-emerald-950/60 dark:to-[#12262A] border border-emerald-300 dark:border-emerald-500/40 min-h-[86px] flex flex-col justify-center">
              <div className="absolute right-1 bottom-0 z-0">
                <AccountWatermarkArt kind="status" />
              </div>
              <p className="relative z-10 font-display text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                Aktiv
              </p>
              <p className="relative z-10 text-[11px] text-emerald-800/80 dark:text-slate-300 font-semibold mt-0.5">
                Hesab Statusu
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Desktop 2-column Contact & Personal Details Cards */}
      {account && (
        <div className="hidden md:grid md:grid-cols-2 gap-4">
          <div className="relative overflow-hidden p-5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 space-y-4">
            <div className="absolute right-2 top-2 z-0">
              <AccountWatermarkArt kind="contact" />
            </div>
            <div className="relative z-10 space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Əlaqə vasitələri
              </p>
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Phone className="w-4 h-4 text-teal-500" />
                <span>Əlaqə Vasitələri</span>
              </h2>
            </div>

            <div className="relative z-10 divide-y divide-slate-200/80 dark:divide-slate-800/80">
              <div className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                      Mobil nömrə
                    </p>
                    <p className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300 truncate">
                      {accountDisplayPhone}
                    </p>
                  </div>
                </div>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                      WhatsApp
                    </p>
                    <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 truncate">
                      {accountDisplayPhone}
                    </p>
                  </div>
                </div>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                      WhatsApp Business
                    </p>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                      {summaryWaBiz || 'Qeyd edilməyib'}
                    </p>
                  </div>
                </div>
                {!summaryWaBiz && (
                  <button
                    type="button"
                    onClick={() => openProfileWith('edit')}
                    className="!min-w-0 !min-h-7 px-2.5 rounded-lg text-[11px] font-bold text-teal-600 dark:text-teal-300 hover:bg-teal-500/10 cursor-pointer shrink-0"
                  >
                    + Əlavə et
                  </button>
                )}
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                      Gmail
                    </p>
                    <p className="text-xs font-bold text-sky-700 dark:text-sky-300 truncate">
                      {accountDisplayEmail}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden p-5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 space-y-4">
            <div className="absolute right-2 top-2 z-0">
              <AccountWatermarkArt kind="personal" />
            </div>
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Şəxsi məlumatlar
                </p>
                <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserRound className="w-4 h-4 text-teal-500" />
                  <span>Şəxsi Məlumatlar</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openProfileWith('edit')}
                className="!min-h-8 h-8 px-3 rounded-lg bg-slate-100 dark:bg-[#192438] hover:bg-slate-200 dark:hover:bg-[#22314A] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Düzəliş et</span>
              </button>
            </div>

            <div className="relative z-10 divide-y divide-slate-200/80 dark:divide-slate-800/80 text-xs">
              {[
                { label: 'Ad və Soyad', value: account.displayName, empty: false },
                { label: 'Telefon', value: accountDisplayPhone, empty: !summaryPhone },
                { label: 'WhatsApp', value: accountDisplayPhone, empty: !summaryPhone },
                { label: 'WhatsApp Business', value: summaryWaBiz || 'Qeyd edilməyib', empty: !summaryWaBiz, addable: true },
                { label: 'E-poçt', value: accountDisplayEmail, empty: !summaryEmail },
                { label: 'Şəhər / Ünvan', value: accountCityLabel || 'Qeyd edilməyib', empty: !accountCityLabel, addable: true },
                { label: 'Əlavə qeyd', value: accountBioNote || 'Qeyd edilməyib', empty: !accountBioNote, addable: true },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-500 dark:text-slate-400 font-semibold w-36 shrink-0">
                    {row.label}
                  </span>
                  <span className={`flex-1 truncate font-semibold ${row.empty ? 'text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-slate-100'}`}>
                    {row.value}
                  </span>
                  {row.addable && row.empty && (
                    <button
                      type="button"
                      onClick={() => openProfileWith('edit')}
                      className="!min-w-0 !min-h-6 px-2 rounded-md border border-slate-300 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-teal-400 hover:text-teal-300 cursor-pointer shrink-0"
                    >
                      + Əlavə et
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div
        data-wl-zone="app:account_hub"
        className="rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 overflow-hidden divide-y md:divide-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:p-0 md:bg-transparent md:dark:bg-transparent md:border-0"
      >
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isLocked = Boolean(item.locked);
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`account-menu-${item.id}`}
              data-wl-item={`account-menu-${item.id}`}
              data-locked={isLocked ? 'true' : undefined}
              disabled={isLocked}
              aria-disabled={isLocked ? 'true' : undefined}
              onClick={() => {
                if (isLocked) return;
                onChangeSubView(item.id);
              }}
              className={`w-full px-3.5 py-3.5 flex items-center justify-between gap-3 transition-colors md:rounded-2xl md:border md:border-slate-200 md:dark:border-slate-800/90 md:bg-white md:dark:bg-[#111A2B] ${
                isLocked
                  ? 'opacity-80 cursor-not-allowed bg-slate-50/70 dark:bg-[#0F1726]'
                  : 'hover:bg-slate-50 dark:hover:bg-[#162238] md:hover:border-teal-500/50 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 text-left">
                  <span className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
                    {item.label}
                  </span>
                  {isLocked && (
                    <span
                      data-testid="account-receipts-coming-soon"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300"
                    >
                      <Lock className="w-2.5 h-2.5 shrink-0" />
                      <span>{comingSoonLabel}</span>
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isLocked ? (
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Future Modules — Visible & Locked with "Gələcəkdə aktiv ediləcək" */}
      <div
        data-testid="account-future-modules-section"
        className="space-y-2.5 pt-1"
      >
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-amber-500" />
          <span>
            {locale === 'en'
              ? 'Upcoming Services (Locked)'
              : locale === 'ru'
                ? 'Будущие сервисы (заблокировано)'
                : locale === 'tr'
                  ? 'Gelecek Hizmetler (Kilitli)'
                  : 'Gələcəkdə Aktiv Ediləcək Xidmətlər'}
          </span>
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {[
            {
              testId: 'account-locked-asan-sima',
              title: 'ASAN Login & SİMA İmza',
              desc:
                locale === 'en'
                  ? 'State digital sign-in & e-signature'
                  : locale === 'ru'
                    ? 'Государственный вход и электронная подпись'
                    : locale === 'tr'
                      ? 'Resmi dijital giriş ve e-imza'
                      : 'Rəsmi dövlət girişi və elektron imza',
              icon: KeyRound,
            },
            {
              testId: 'account-locked-kyc-voen',
              title:
                locale === 'en'
                  ? 'VÖEN / KYC Verification'
                  : locale === 'ru'
                    ? 'Проверка VÖEN / KYC'
                    : locale === 'tr'
                      ? 'VÖEN / KYC Doğrulama'
                      : 'Dövlət VÖEN / KYC Verifikasiyası',
              desc:
                locale === 'en'
                  ? 'Verified VÖEN/KYC trust badges'
                  : locale === 'ru'
                    ? 'Подтверждённые значки VÖEN/KYC'
                    : locale === 'tr'
                      ? 'Doğrulanmış VÖEN/KYC rozetleri'
                      : 'Təsdiqlənmiş VÖEN / KYC nişanları',
              icon: ShieldCheck,
            },
            {
              testId: 'account-locked-referral',
              title:
                locale === 'en'
                  ? 'Invite a Friend (Referral)'
                  : locale === 'ru'
                    ? 'Пригласи друга (Бонусы)'
                    : locale === 'tr'
                      ? 'Arkadaşını Davet Et (Bonus)'
                      : '“Dostunu dəvət et” Referral Bonus',
              desc:
                locale === 'en'
                  ? 'Referral bonus rewards program'
                  : locale === 'ru'
                    ? 'Реферальная программа бонусов'
                    : locale === 'tr'
                      ? 'Davet bonus programı'
                      : 'Dost dəvəti üzrə bonus mexanizmi',
              icon: Gift,
            },
            {
              testId: 'account-locked-b2b-company',
              title:
                locale === 'en'
                  ? '+1 B2B: Companies & Fleet'
                  : locale === 'ru'
                    ? '+1 B2B: Компании и автопарк'
                    : locale === 'tr'
                      ? '+1 B2B: Şirketler ve Filo'
                      : '+1 B2B: Şirkətlər & Karqo Donanma',
              desc:
                locale === 'en'
                  ? 'Tenders, e-invoices & corporate staff'
                  : locale === 'ru'
                    ? 'Тендеры, э-счета и корпоративный штат'
                    : locale === 'tr'
                      ? 'İhale, e-fatura ve kurumsal kadro'
                      : 'Tender, e-qaimə və korporativ heyət',
              icon: Building2,
            },
            {
              testId: 'account-locked-app-stores',
              title: 'Google Play & iOS App Store',
              desc:
                locale === 'en'
                  ? 'Official mobile store releases'
                  : locale === 'ru'
                    ? 'Официальные релизы в магазинах приложений'
                    : locale === 'tr'
                      ? 'Resmi mağaza sürümleri'
                      : 'Rəsmi mobil mağaza buraxılışları',
              icon: Smartphone,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.testId}
                type="button"
                disabled
                aria-disabled="true"
                data-locked="true"
                data-testid={item.testId}
                className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-[#0F1726] border border-amber-300/60 dark:border-amber-700/50 opacity-85 cursor-not-allowed flex items-start justify-between gap-2.5 text-left"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                      {item.desc}
                    </p>
                    <span className="inline-flex items-center gap-1 pt-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      <Lock className="w-2.5 h-2.5 shrink-0" />
                      <span>
                        {locale === 'en'
                          ? 'Will be activated in future'
                          : locale === 'ru'
                            ? 'Будет активировано в будущем'
                            : locale === 'tr'
                              ? 'Gelecekte aktif edilecek'
                              : 'Gələcəkdə aktiv ediləcək'}
                      </span>
                    </span>
                  </div>
                </div>
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
              </button>
            );
          })}
        </div>
      </div>
      {/* Direct Sign Out & Account Deletion Actions (Visible on both Mobile & Desktop) */}
      {account && (
        <div
          data-testid="account-hub-session-actions"
          className="pt-1 space-y-2.5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="account-hub-signout-btn"
              onClick={() => void signOut()}
              className="w-full min-h-11 rounded-2xl border border-rose-300 dark:border-rose-800/80 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('auth.signOut')}</span>
            </button>

            {!confirmDeleteOpen ? (
              <button
                type="button"
                data-testid="account-hub-delete-btn"
                onClick={() => setConfirmDeleteOpen(true)}
                className="w-full min-h-11 rounded-2xl border border-rose-400/70 dark:border-rose-800/80 bg-white dark:bg-[#1A1016] hover:bg-rose-600 text-rose-700 dark:text-rose-400 hover:text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('acc.deleteAccount')}</span>
              </button>
            ) : (
              <div
                data-testid="account-hub-delete-confirm"
                className="p-3 rounded-2xl border border-rose-400 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-[11px] font-bold text-rose-900 dark:text-rose-200">
                  Hesabınız silinsin?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="min-h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2B] text-slate-800 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                  >
                    Ləğv et
                  </button>
                  <button
                    type="button"
                    data-testid="account-hub-delete-confirm-btn"
                    onClick={() => {
                      setConfirmDeleteOpen(false);
                      deleteAccount();
                    }}
                    className="min-h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer"
                  >
                    Bəli, sil
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
