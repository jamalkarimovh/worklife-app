import {
  ChevronRight,
  CreditCard,
  FileText,
  Headphones,
  Lock,
  LogOut,
  Mail,
  Phone,
  Settings,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { type WalletState } from '../../services/worklifeStore.ts';
import { AvatarBadge } from '../../shared/components/AvatarBadge.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import { PaymentsWalletModule } from '../payments/PaymentsWalletModule.tsx';
import { PersonalMessagesScreen } from './account/PersonalMessagesScreen.tsx';
import { PrivacyScreen } from './account/PrivacyScreen.tsx';
import { SettingsScreen } from './account/SettingsScreen.tsx';
import { SupportScreen } from './account/SupportScreen.tsx';
import { ProfileScreen } from './profile/ProfileScreen.tsx';

export type AccountSubView =
  | 'hub'
  | 'profile'
  | 'personal_messages'
  | 'account_details'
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
  const { account, contactPhone, whatsappBusinessPhone, email, maskedPhone, signOut } = useAuth();
  const rawPhone = (contactPhone || maskedPhone || '').trim();
  const rawWaBiz = (whatsappBusinessPhone || '').trim();
  const summaryPhone = rawPhone.includes('@') ? '' : rawPhone;
  const summaryWaBiz = rawWaBiz.includes('@') ? '' : rawWaBiz;
  const summaryEmail = (email || '').includes('@')
    ? email
    : rawPhone.includes('@')
      ? rawPhone
      : '';

  if (subView === 'profile') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            {t('acc.backToHub')}
          </button>
        </div>
        <ProfileScreen
          activePortal={activePortal}
          onChangePortal={onChangePortal}
          onReturnToAdminPanel={onReturnToAdminPanel}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  if (subView === 'personal_messages') {
    return <PersonalMessagesScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />;
  }

  if (subView === 'account_details') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            {t('acc.backToHub')}
          </button>
        </div>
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

  if (subView === 'support') {
    return <SupportScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />;
  }

  if (subView === 'settings') {
    return <SettingsScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />;
  }

  if (subView === 'privacy') {
    return <PrivacyScreen onBack={() => onChangeSubView('hub')} onShowToast={onShowToast} />;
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
        <button
          type="button"
          onClick={() => onChangeSubView('hub')}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          {t('acc.backToHub')}
        </button>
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

  return (
    <div className="p-4 lg:p-6 space-y-4">
      {account && (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 flex items-center gap-3">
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

      <div
        data-wl-zone="app:account_hub"
        className="rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 overflow-hidden divide-y md:divide-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:p-3 md:bg-transparent md:dark:bg-transparent md:border-0"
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
              className={`w-full px-3.5 py-3 flex items-center justify-between gap-3 transition-colors md:rounded-2xl md:border md:border-slate-200 md:dark:border-slate-800 md:bg-white md:dark:bg-[#1E293B] ${
                isLocked
                  ? 'opacity-75 cursor-not-allowed bg-slate-50/70 dark:bg-slate-900/40'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer'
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

      <button
        type="button"
        onClick={signOut}
        className="w-full min-h-11 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100/80 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>{t('acc.signOut')}</span>
      </button>
    </div>
  );
}
