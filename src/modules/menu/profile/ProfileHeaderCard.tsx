import { Camera, Check, Copy, Mail, Phone, ShieldCheck, Star, User } from 'lucide-react';
import { type PublicUserAccount, isSafeImageUrl } from '../../../core/security.ts';
import { SUBSCRIPTION_TIERS, type PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';

interface ProfileHeaderCardProps {
  account: PublicUserAccount;
  activePortal: PortalId;
  maskedPhone: string;
  email: string;
  copiedId: boolean;
  completedJobsOverride?: number;
  onOpenAvatarModal: () => void;
  onCopyIdCode: () => void;
}

export function ProfileHeaderCard({
  account,
  activePortal,
  maskedPhone,
  email,
  copiedId,
  completedJobsOverride,
  onOpenAvatarModal,
  onCopyIdCode,
}: ProfileHeaderCardProps) {
  const { t } = useI18n();
  const currentTier = account.subscriptionTier ?? 'standart';
  const tierConfig = SUBSCRIPTION_TIERS[currentTier] ?? SUBSCRIPTION_TIERS.standart;
  const safeAvatar = isSafeImageUrl(account.avatarUrl) ? account.avatarUrl : undefined;

  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenAvatarModal}
            aria-label="Profil şəkli əməliyyatları"
            className="relative group w-12 h-12 rounded-2xl bg-teal-600/10 border border-teal-500/30 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
          >
            {safeAvatar ? (
              <img
                src={safeAvatar}
                alt={account.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-6 h-6 text-teal-600" />
            )}
            <span className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
              <Camera className="w-4 h-4" />
            </span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {account.displayName}
              </p>
              {account.verified && <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-extrabold text-slate-700 dark:text-slate-200">
                ID: {account.userIdCode ?? '--------'}
              </span>
              <button
                type="button"
                data-testid="copy-user-id-btn"
                onClick={onCopyIdCode}
                className="min-h-6 px-2 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[9.5px] font-bold text-teal-700 dark:text-teal-300 inline-flex items-center gap-0.5 cursor-pointer"
              >
                {copiedId ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                <span>{copiedId ? t('profile.copiedId') : t('profile.copyIdBtn')}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
              <Phone className="w-3 h-3" />
              <span>{maskedPhone}</span>
            </p>
            {email && (
              <p className="text-[10.5px] text-slate-400 flex items-center gap-1 truncate">
                <Mail className="w-3 h-3" />
                <span className="truncate">{email}</span>
              </p>
            )}
            {activePortal === 'market' && account.marketName && (
              <p className="text-[10.5px] text-amber-600 dark:text-amber-400 font-bold truncate mt-0.5">
                {account.marketName}
                {account.marketHours ? ` (${account.marketHours})` : ''}
              </p>
            )}
          </div>
        </div>

        <span className="px-2 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold inline-flex items-center gap-1 shrink-0">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{account.rating.toFixed(1)}</span>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
        <div>
          <p className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
            {completedJobsOverride ?? account.completedJobs}
          </p>
          <p className="text-[10px] text-slate-500">{t('profile.completedJobs')}</p>
        </div>
        <div>
          <p className="font-mono text-sm font-extrabold text-teal-600 dark:text-teal-400">
            {tierConfig.title}
          </p>
          <p className="text-[10px] text-slate-500">Paket</p>
        </div>
        <div>
          <p className="font-mono text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
            Verified
          </p>
          <p className="text-[10px] text-slate-500">Status</p>
        </div>
      </div>
    </div>
  );
}
