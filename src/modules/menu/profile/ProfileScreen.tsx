import { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, BriefcaseBusiness, CheckCircle2, ExternalLink, Flag, LogOut, MapPin, MessageSquare, Navigation, Star, Truck, X } from 'lucide-react';
import type { Coordinates, PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import {
  buildExternalAppLaunchPayload,
  launchExternalTransportApp,
} from '../../../services/externalAppLauncher.ts';
import {
  acknowledgeWorkerArrivalByEmployer,
  confirmMaterialReceivedByWorker,
  formatJobPrice,
  loadJobs,
  loadMarketOrders,
  markWorkerArrivedAtJob,
  subscribeWorkLifeState,
} from '../../../services/worklifeStore.ts';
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
  onOpenPersonalMessages?: () => void;
  onShowToast?: (msg: string) => void;
}

export function ProfileScreen({
  activePortal,
  onChangePortal,
  onOpenPersonalMessages,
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
  const [dismissedOrderIds, setDismissedOrderIds] = useState<string[]>([]);
  const [expandedNavJobId, setExpandedNavJobId] = useState<string | null>(null);
  const pickersRef = useRef<{ openGallery: () => void; openCamera: () => void } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeWorkLifeState(() => setJobsVersion((v) => v + 1));
  }, []);

  const acceptedWorkerJobs = useMemo(() => {
    void jobsVersion;
    if (!account) return [];
    return loadJobs().filter(
      (j) =>
        j.status === 'assigned' &&
        (j.selectedWorkerId === account.uid ||
          j.approvedWorkerIds?.includes(account.uid) ||
          j.reservations.some((r) => r.workerId === account.uid && r.status === 'approved'))
    );
  }, [account, jobsVersion]);

  const employerInProgressJobs = useMemo(() => {
    void jobsVersion;
    if (!account) return [];
    return loadJobs().filter(
      (j) => j.status === 'assigned' && j.employerId === account.uid
    );
  }, [account, jobsVersion]);

  const completedWorkerJobs = useMemo(() => {
    void jobsVersion;
    if (!account) return [];
    return loadJobs().filter(
      (j) =>
        j.status === 'completed' &&
        (j.selectedWorkerId === account.uid || j.approvedWorkerIds?.includes(account.uid))
    );
  }, [account, jobsVersion]);

  const workerCourierOrders = useMemo(() => {
    void jobsVersion;
    return loadMarketOrders().filter(
      (ord) =>
        (ord.deliveryMethod !== 'pickup' || Boolean(ord.courierName)) &&
        !dismissedOrderIds.includes(ord.id) &&
        ord.status !== 'rejected'
    );
  }, [jobsVersion, dismissedOrderIds]);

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

      {activePortal === 'employer' && employerInProgressJobs.length > 0 && (
        <div
          data-testid="employer-profile-inprogress-jobs"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-300 dark:border-amber-700 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <BriefcaseBusiness className="w-4 h-4 text-amber-600" />
              <span>{t('emp.inProgressJobs')}</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
              {t('emp.jobInProgressBtn')} ({employerInProgressJobs.length})
            </span>
          </div>
          <div className="space-y-2">
            {employerInProgressJobs.map((job) => {
              const hasArrival = Boolean(job.workerArrivedAtIso) && !job.employerAckArrivalAtIso;
              return (
                <div
                  key={job.id}
                  data-testid={`employer-profile-job-${job.id}`}
                  className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-900 dark:text-white truncate">
                      #{job.jobNumber} · {job.title}
                    </span>
                    <span className="font-mono text-[11px] font-extrabold text-teal-700 dark:text-teal-300 shrink-0">
                      {formatJobPrice(job, t('emp.priceNegotiable'))}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                    <span>{job.exactAddressNote}</span>
                  </p>
                  {hasArrival && (
                    <button
                      type="button"
                      data-testid={`profile-worker-arrived-alert-${job.id}`}
                      onClick={() => {
                        acknowledgeWorkerArrivalByEmployer(job.id, account.uid);
                        setJobsVersion((v) => v + 1);
                        notify(t('emp.workerArrivedAckToast'));
                      }}
                      className="wl-alert-blink w-full min-h-9 px-3 rounded-lg border text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BellRing className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('emp.workerArrivedFlashingBtn')}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activePortal === 'worker' && acceptedWorkerJobs.length > 0 && (
        <div
          data-testid="worker-profile-accepted-jobs"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-300 dark:border-teal-700 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <BriefcaseBusiness className="w-4 h-4 text-teal-600" />
              <span>{t('worker.acceptedJobsTitle')}</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
              {acceptedWorkerJobs.length}
            </span>
          </div>
          <div className="space-y-2">
            {acceptedWorkerJobs.map((job) => {
              const workerOrigin: Coordinates = { lat: 40.3768, lng: 49.8262 };
              const gmapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${workerOrigin.lat.toFixed(5)},${workerOrigin.lng.toFixed(5)}&destination=${job.exactCoords.lat.toFixed(5)},${job.exactCoords.lng.toFixed(5)}&travelmode=driving`;
              const wazePayload = buildExternalAppLaunchPayload('waze', workerOrigin, job.exactCoords, job.exactAddressNote);
              const navOpen = expandedNavJobId === job.id;
              return (
                <div
                  key={job.id}
                  data-testid={`worker-accepted-job-card-${job.id}`}
                  className="p-2.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 dark:text-white truncate">
                        #{job.jobNumber} · {job.title}
                      </p>
                      <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                        <span>{job.exactAddressNote}</span>
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-extrabold text-teal-700 dark:text-teal-300 shrink-0">
                      {formatJobPrice(job, t('emp.priceNegotiable'))}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {job.workerArrivedAtIso ? (
                      <span
                        data-testid={`worker-arrived-done-${job.id}`}
                        className="min-h-9 px-2.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[11px] font-extrabold flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('worker.arrivedDoneBadge')}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid={`worker-arrived-btn-${job.id}`}
                        onClick={() => {
                          markWorkerArrivedAtJob(job.id, account.uid);
                          setJobsVersion((v) => v + 1);
                          notify(`${t('worker.arrivedBtn')} · ${t('emp.workerArrivedFlashingBtn')}`);
                        }}
                        className="min-h-9 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('worker.arrivedBtn')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid={`profile-go-to-address-btn-${job.id}`}
                      onClick={() => setExpandedNavJobId(navOpen ? null : job.id)}
                      className="min-h-9 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('worker.goToAddressBtn')}</span>
                    </button>
                  </div>

                  {navOpen && (
                    <div
                      data-testid={`profile-nav-options-${job.id}`}
                      className="grid grid-cols-2 gap-1.5 pt-1"
                    >
                      <a
                        href={gmapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-8 px-2 rounded-lg bg-slate-900 text-white text-[10.5px] font-bold flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{t('worker.openGoogleMaps')}</span>
                      </a>
                      <a
                        href={wazePayload.webUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => launchExternalTransportApp(e, wazePayload, account.uid)}
                        className="min-h-8 px-2 rounded-lg bg-sky-600 text-white text-[10.5px] font-bold flex items-center justify-center gap-1"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>{t('deliv.openWaze')}</span>
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activePortal === 'worker' && (
        <div
          data-testid="worker-completed-history"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{t('profile.completedHistoryTitle')}</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold">
              {completedWorkerJobs.length}
            </span>
          </div>

          {completedWorkerJobs.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('profile.noCompletedHistory')}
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
                        {job.exactAddressNote} · {formatJobPrice(job, t('emp.priceNegotiable'))}
                      </p>
                    </div>
                    {earnedStars ? (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{earnedStars}</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                        {t('profile.doneBadge')}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activePortal === 'worker' && workerCourierOrders.length > 0 && (
        <div
          data-testid="worker-profile-courier-orders"
          className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              <span>{t('profile.courierHandoverTitle')}</span>
            </h3>
            <span className="text-[11px] font-bold text-slate-400">
              {workerCourierOrders.length}
            </span>
          </div>
          <div className="space-y-2">
            {workerCourierOrders.slice(0, 5).map((ord) => {
              const canConfirm =
                ord.status === 'courier_delivered' || ord.deliveryMethod === 'pickup';
              return (
                <div
                  key={ord.id}
                  data-testid={`profile-courier-card-${ord.id}`}
                  className="p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 dark:text-white truncate">
                        {t('map.orderLabel')} #{ord.jobNumber} · {ord.courierName || t('profile.courierAssigning')}
                      </p>
                      <p className="text-[10.5px] text-slate-600 dark:text-slate-300 truncate">
                        {ord.storeName} · {ord.itemsSummary}
                      </p>
                      {(ord.courierVehicleBrand || ord.courierVehiclePlate) && (
                        <p className="text-[10px] text-slate-500">
                          {ord.courierVehicleBrand || t('profile.vehicleDefault')}{' '}
                          {ord.courierVehiclePlate ? `(${ord.courierVehiclePlate})` : ''}
                        </p>
                      )}
                    </div>
                    {ord.status === 'delivered' && (
                      <button
                        type="button"
                        data-testid={`dismiss-profile-order-${ord.id}`}
                        aria-label={t('common.close')}
                        onClick={() =>
                          setDismissedOrderIds((prev) =>
                            prev.includes(ord.id) ? prev : [...prev, ord.id]
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {ord.status === 'delivered' ? (
                    <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('profile.receivedNotified')}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid={`profile-confirm-received-${ord.id}`}
                      disabled={!canConfirm}
                      onClick={() => {
                        if (!canConfirm) return;
                        confirmMaterialReceivedByWorker(ord.id, account.uid);
                        setJobsVersion((v) => v + 1);
                        notify(t('map.receivedNotifiedToast'));
                      }}
                      className={`w-full min-h-9 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 ${
                        canConfirm
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('map.workerConfirmReceived')}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {onOpenPersonalMessages && (
        <button
          type="button"
          data-testid="profile-personal-messages-btn"
          onClick={onOpenPersonalMessages}
          className="w-full p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>{t('dm.openFromProfile')} · {t('acc.personalMessages')}</span>
          </span>
          <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">{t('dm.openArrow')}</span>
        </button>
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
