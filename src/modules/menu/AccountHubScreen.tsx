import {
  ChevronRight,
  CreditCard,
  Headphones,
  Lock,
  LogOut,
  MessageSquare,
  Settings,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import type { WalletState } from '../../services/worklifeStore.ts';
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
  | 'support'
  | 'settings'
  | 'privacy';

interface AccountScreenProps {
  subView: AccountSubView;
  onChangeSubView: (v: AccountSubView) => void;
  activePortal: PortalId;
  wallet: WalletState;
  onChangePortal: (portal: PortalId) => void;
  onShowToast: (msg: string) => void;
}

export function AccountScreen({
  subView,
  onChangeSubView,
  activePortal,
  wallet,
  onChangePortal,
  onShowToast,
}: AccountScreenProps) {
  const { t } = useI18n();
  const { account, maskedPhone, signOut } = useAuth();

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
          onOpenPersonalMessages={() => onChangeSubView('personal_messages')}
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

  const menuItems: Array<{
    id: Exclude<AccountSubView, 'hub'>;
    label: string;
    icon: typeof UserRound;
    tone: string;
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
      id: 'personal_messages',
      label: t('acc.personalMessages'),
      icon: MessageSquare,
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
  ];

  return (
    <div className="p-4 space-y-4">
      {account && (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <AvatarBadge
            name={account.displayName}
            avatarUrl={account.avatarUrl}
            verified={account.verified}
            sizeClassName="w-11 h-11 rounded-full"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {account.displayName}
              </p>
              {account.verified && <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{maskedPhone}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`account-menu-${item.id}`}
              onClick={() => onChangeSubView(item.id)}
              className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
                  {item.label}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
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
