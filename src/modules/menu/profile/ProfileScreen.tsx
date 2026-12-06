import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, LogOut, Star } from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import { loadJobs, subscribeWorkLifeState } from '../../../services/worklifeStore.ts';
import { copyTextToClipboard } from '../../../shared/utils/clipboard.ts';
import { useAuth } from '../../auth/AuthModule.tsx';
import { AvatarActionModal } from './AvatarActionModal.tsx';
import { OwnedPortalsCard } from './OwnedPortalsCard.tsx';
import { PersonalDetailsForm } from './PersonalDetailsForm.tsx';
import { ProfileHeaderCard } from './ProfileHeaderCard.tsx';
import {
  SubscriptionCheckoutModal,
  type PendingSubscriptionTarget,
} from './SubscriptionCheckoutModal.tsx';
import { SubscriptionPlansCard } from './SubscriptionPlansCard.tsx';

interface ProfileScreenProps {
  activePortal: PortalId;
  onChangePortal: (portal: PortalId) => void;
  onShowToast?: (msg: string) => void;
}

export function ProfileScreen({
  activePortal,
  onChangePortal,
  onShowToast,
}: ProfileScreenProps) {
  const { t } = useI18n();
  const {
    account,
    contactPhone,
    whatsappPhone,
    email,
    maskedPhone,
    setSubscriptionTier,
    setMarketSubscriptionTier,
    setCourierSubscriptionTier,
    toggleOwnedPortal,
    updateProfileInfo,
    signOut,
  } = useAuth();

  const [showAvatarActionModal, setShowAvatarActionModal] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [pendingSubTier, setPendingSubTier] = useState<PendingSubscriptionTarget | null>(null);
  const [jobsVersion, setJobsVersion] = useState(0);
  const pickersRef = useRef<{ openGallery: () => void; openCamera: () => void } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeWorkLifeState(() => setJobsVersion((v) => v + 1));
  }, []);

  const completedWorkerJobs = useMemo(() => {
    void jobsVersion;
    if (!account) return [];
    return loadJobs().filter(
      (j) =>
        j.status === 'completed' &&
        (j.selectedWorkerId === account.uid || j.approvedWorkerIds?.includes(account.uid))
    );
  }, [account, jobsVersion]);

  if (!account) return null;

  const notify = (msg: string) => onShowToast?.(msg);

  const handleCopyIdCode = async () => {
    const code = account.userIdCode ?? '';
    if (!code) return;
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopiedId(true);
      notify(`ID kodunuz kopyalandı: ${code}`);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 2000);
    } else {
      notify('Kopyalama dəstəklənmir');
    }
  };

  const applyTier = (role: 'worker' | 'market' | 'delivery', tier: 'standart' | 'pro' | 'ultra') => {
    if (role === 'worker') setSubscriptionTier(tier);
    else if (role === 'market') setMarketSubscriptionTier(tier);
    else setCourierSubscriptionTier(tier);
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
        {t('profile.heading')}
      </h1>

      <ProfileHeaderCard
        account={account}
        activePortal={activePortal}
        maskedPhone={maskedPhone}
        email={email}
        copiedId={copiedId}
        completedJobsOverride={
          activePortal === 'worker'
            ? Math.max(account.completedJobs, completedWorkerJobs.length)
            : undefined
        }
        onOpenAvatarModal={() => setShowAvatarActionModal(true)}
        onCopyIdCode={() => void handleCopyIdCode()}
      />

      {activePortal === 'worker' && (
        <div
          data-testid="worker-completed-history"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Bitirdiyim İşlər</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold">
              {completedWorkerJobs.length}
            </span>
          </div>

          {completedWorkerJobs.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tamamlanmış iş hələ yoxdur. İş bitdikdə burada əks olunacaq.
            </p>
          ) : (
            <div className="space-y-1.5">
              {completedWorkerJobs.map((job) => {
                const earnedStars =
                  job.workerRatings?.[account.uid]?.stars ?? job.workerRatingGiven;
                return (
                  <div
                    key={job.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        #{job.jobNumber} · {job.title}
                      </p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        {job.exactAddressNote} · {job.price} {job.currencySymbol}
                      </p>
                    </div>
                    {earnedStars ? (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{earnedStars}</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                        Bitdi
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <PersonalDetailsForm
        key={`${account.uid}:${account.roleProfilesSyncedAtIso ?? ''}:${account.avatarUrl ?? ''}`}
        account={account}
        activePortal={activePortal}
        contactPhone={contactPhone}
        whatsappPhone={whatsappPhone}
        email={email}
        copiedId={copiedId}
        onCopyIdCode={() => void handleCopyIdCode()}
        onShowToast={notify}
        onRegisterPickers={(p) => {
          pickersRef.current = p;
        }}
        onSave={(payload) =>
          updateProfileInfo({
            displayName: payload.displayName,
            phone: payload.phone,
            whatsapp: payload.whatsapp,
            email: payload.email,
            avatarUrl: payload.avatarUrl,
            vehicleBrand: payload.vehicleBrand,
            vehicleColor: payload.vehicleColor,
            vehiclePlate: payload.vehiclePlate,
            vehiclePhotoUrl: payload.vehiclePhotoUrl,
            marketName: payload.marketName,
            marketAddress: payload.marketAddress,
            marketHours: payload.marketHours,
          })
        }
      />

      <SubscriptionPlansCard
        account={account}
        onSelectFreeTier={(role, tier) => {
          applyTier(role, tier);
          notify('Standart paket seçildi');
        }}
        onRequestUpgrade={(target) => setPendingSubTier(target)}
      />

      <OwnedPortalsCard
        account={account}
        activePortal={activePortal}
        onChangePortal={onChangePortal}
        onToggleOwnedPortal={toggleOwnedPortal}
        onShowToast={notify}
      />

      <button
        type="button"
        onClick={signOut}
        className="w-full min-h-11 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>{t('auth.signOut')}</span>
      </button>

      {showAvatarActionModal && (
        <AvatarActionModal
          hasAvatar={isSafeImageUrl(account.avatarUrl)}
          onPickGallery={() => {
            setShowAvatarActionModal(false);
            pickersRef.current?.openGallery();
          }}
          onPickCamera={() => {
            setShowAvatarActionModal(false);
            pickersRef.current?.openCamera();
          }}
          onRemoveAvatar={() => {
            updateProfileInfo({
              displayName: account.displayName,
              phone: contactPhone,
              whatsapp: whatsappPhone,
              email,
              clearAvatar: true,
            });
            setShowAvatarActionModal(false);
            notify('Profil şəkli silindi');
          }}
          onClose={() => setShowAvatarActionModal(false)}
        />
      )}

      {pendingSubTier && (
        <SubscriptionCheckoutModal
          pending={pendingSubTier}
          userIdCode={account.userIdCode}
          onPaid={applyTier}
          onShowToast={notify}
          onClose={() => setPendingSubTier(null)}
        />
      )}
    </div>
  );
}
