import { useEffect, useMemo, useRef, useState } from 'react';
import { BriefcaseBusiness, Check, CheckCircle2, Copy, Flag, KeyRound, LogOut, MapPin, Send, Shield, Star, Trash2, Truck, X } from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import {
  confirmMaterialReceivedByWorker,
  formatJobPrice,
  loadJobs,
  loadMarketOrders,
  loadProtectedCompletedJobs,
  markWorkerArrivedAtJob,
  rateCompletedJobEmployer,
  sendThreadMessage,
  subscribeWorkLifeState,
} from '../../../services/worklifeStore.ts';
import { copyTextToClipboard } from '../../../shared/utils/clipboard.ts';
import { useAuth } from '../../auth/AuthModule.tsx';
import { AvatarActionModal } from './AvatarActionModal.tsx';
import { AdminDashboardModal } from '../../admin/AdminDashboardModal.tsx';
import { PersonalDetailsForm } from './PersonalDetailsForm.tsx';
import { ProfileHeaderCard } from './ProfileHeaderCard.tsx';
import {
  SubscriptionCheckoutModal,
  type PendingSubscriptionTarget,
} from './SubscriptionCheckoutModal.tsx';
import { SubscriptionPlansCard } from './SubscriptionPlansCard.tsx';
import { WorkerPortfolioGallery } from './WorkerPortfolioGallery.tsx';

interface ProfileScreenProps {
  activePortal: PortalId;
  onChangePortal: (portal: PortalId) => void;
  onReturnToAdminPanel?: () => void;
  onShowToast?: (msg: string) => void;
  initialEditPersonal?: boolean;
  initialOpenAvatar?: boolean;
}

export function ProfileScreen({
  activePortal,
  onReturnToAdminPanel,
  onShowToast,
  initialEditPersonal = false,
  initialOpenAvatar = false,
}: ProfileScreenProps) {
  const { t } = useI18n();
  const {
    account,
    contactPhone,
    whatsappPhone,
    whatsappBusinessPhone,
    email,
    maskedPhone,
    setSubscriptionTier,
    setMarketSubscriptionTier,
    setCourierSubscriptionTier,
    updateProfileInfo,
    changePassword,
    signOut,
    deleteAccount,
  } = useAuth();

  const [showAvatarActionModal, setShowAvatarActionModal] = useState(initialOpenAvatar);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPinJobId, setCopiedPinJobId] = useState<string | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [pendingSubTier, setPendingSubTier] = useState<PendingSubscriptionTarget | null>(null);
  const [jobsVersion, setJobsVersion] = useState(0);
  const [dismissedOrderIds, setDismissedOrderIds] = useState<string[]>([]);
  const [ratingEmployerJobId, setRatingEmployerJobId] = useState<string | null>(null);
  const [employerStarsDraft, setEmployerStarsDraft] = useState(5);
  const [employerCommentDraft, setEmployerCommentDraft] = useState('');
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
    const byId = new Map<string, ReturnType<typeof loadJobs>[number]>();
    for (const j of [...loadProtectedCompletedJobs(), ...loadJobs()]) {
      if (
        j.status === 'completed' &&
        (j.selectedWorkerId === account.uid || j.approvedWorkerIds?.includes(account.uid))
      ) {
        byId.set(j.id, j);
      }
    }
    return Array.from(byId.values());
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
    <div className="p-4 lg:px-6 lg:py-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-lg lg:text-2xl font-extrabold text-slate-900 dark:text-white">
          {t('profile.heading')}
        </h1>
        <button
          type="button"
          data-testid="profile-top-signout-btn"
          onClick={signOut}
          className="!min-h-8 h-8 px-3 rounded-xl border border-rose-300 dark:border-rose-800/80 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t('auth.signOut')}</span>
        </button>
      </div>

      {(account.accountType === 'admin' || account.accountType === 'super_admin') && (
        <button
          type="button"
          data-testid="open-admin-panel-btn"
          onClick={() => {
            if (onReturnToAdminPanel) {
              onReturnToAdminPanel();
            } else {
              setShowAdminModal(true);
            }
          }}
          className="w-full min-h-11 px-4 rounded-2xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Shield className="w-4 h-4" />
          <span>
            {account.accountType === 'super_admin'
              ? 'Super Admin Panelini Aç'
              : 'Admin Panelini Aç'}
          </span>
        </button>
      )}

      <ProfileHeaderCard
        account={account}
        activePortal={activePortal}
        contactPhone={contactPhone}
        whatsappPhone={whatsappPhone}
        whatsappBusinessPhone={whatsappBusinessPhone}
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
          className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-amber-300 dark:border-amber-700 space-y-2.5"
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
            {employerInProgressJobs.map((job) => (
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
                <div className="p-2 rounded-lg bg-white/90 dark:bg-slate-900 border border-amber-200 dark:border-amber-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{t('emp.handoverPinLabel')}:</span>
                    </span>
                    <span className="font-mono text-xs font-black tracking-widest text-slate-900 dark:text-white">
                      {job.handoverPin}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid={`profile-copy-pin-btn-${job.id}`}
                      onClick={async () => {
                        await copyTextToClipboard(job.handoverPin);
                        setCopiedPinJobId(job.id);
                        onShowToast?.('Təhvil PIN kodu kopyalandı');
                        window.setTimeout(() => setCopiedPinJobId(null), 1500);
                      }}
                      className="min-h-8 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedPinJobId === job.id ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedPinJobId === job.id ? 'Kopyalandı' : 'Kopyala'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`profile-send-pin-btn-${job.id}`}
                      onClick={() => {
                        sendThreadMessage({
                          threadId: `job_chat_${job.id}`,
                          senderId: account.uid,
                          senderName: account.displayName,
                          senderRole: 'employer',
                          text: `Təhvil PIN kodu (#${job.jobNumber}): ${job.handoverPin}`,
                        });
                        onShowToast?.('Təhvil PIN kodu ustaya göndərildi');
                      }}
                      className="min-h-8 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Ustaya göndər</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activePortal === 'worker' && acceptedWorkerJobs.length > 0 && (
        <div
          data-testid="worker-profile-accepted-jobs"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-teal-300 dark:border-teal-700 space-y-2.5"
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

                  <div>
                    {job.workerArrivedAtIso ? (
                      <span
                        data-testid={`worker-arrived-done-${job.id}`}
                        className="w-full min-h-9 px-2.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[11px] font-extrabold flex items-center justify-center gap-1"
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
                        className="w-full min-h-9 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('worker.arrivedBtn')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activePortal === 'worker' && (
        <div
          data-testid="worker-completed-history"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200/90 dark:border-slate-800 space-y-2.5"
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
                const isRatingThis = ratingEmployerJobId === job.id;
                return (
                  <div
                    key={job.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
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

                    {job.employerRatingGiven ? (
                      <div
                        data-testid={`worker-employer-rated-${job.id}`}
                        className="text-[10.5px] text-teal-700 dark:text-teal-300 font-semibold flex items-center gap-1"
                      >
                        <Star className="w-3 h-3 fill-teal-500 text-teal-500 shrink-0" />
                        <span>
                          İşsahibinə verdiyiniz qiymət: {job.employerRatingGiven}/5
                          {job.employerReviewComment ? ` — "${job.employerReviewComment}"` : ''}
                        </span>
                      </div>
                    ) : isRatingThis ? (
                      <div
                        data-testid={`worker-rate-employer-form-${job.id}`}
                        className="p-2 rounded-lg bg-white dark:bg-[#111A2B] border border-teal-200 dark:border-teal-800 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            {job.employerName} · Qiymət ver:
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <button
                                key={s}
                                type="button"
                                data-testid={`worker-rate-employer-star-${s}`}
                                onClick={() => setEmployerStarsDraft(s)}
                                aria-label={`${s} ulduz`}
                                className="p-0.5 cursor-pointer"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    s <= employerStarsDraft
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          maxLength={160}
                          data-testid={`worker-rate-employer-comment-${job.id}`}
                          value={employerCommentDraft}
                          onChange={(e) => setEmployerCommentDraft(e.target.value)}
                          placeholder="İşsahibi haqqında qısa rəyiniz (istəyə bağlı)..."
                          className="w-full min-h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none focus:border-teal-500"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            data-testid={`worker-rate-employer-submit-${job.id}`}
                            onClick={() => {
                              rateCompletedJobEmployer(
                                job.id,
                                account.uid,
                                employerStarsDraft,
                                employerCommentDraft
                              );
                              setJobsVersion((v) => v + 1);
                              setRatingEmployerJobId(null);
                              setEmployerCommentDraft('');
                              notify(`İşsahibinə ${employerStarsDraft}/5 qiymət verildi!`);
                            }}
                            className="flex-1 min-h-8 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold cursor-pointer"
                          >
                            Göndər
                          </button>
                          <button
                            type="button"
                            onClick={() => setRatingEmployerJobId(null)}
                            className="min-h-8 px-3 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold cursor-pointer"
                          >
                            Ləğv et
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-testid={`worker-open-rate-employer-${job.id}`}
                        onClick={() => {
                          setRatingEmployerJobId(job.id);
                          setEmployerStarsDraft(5);
                          setEmployerCommentDraft('');
                        }}
                        className="w-full min-h-8 rounded-lg bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>İşsahibini qiymətləndir</span>
                      </button>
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
          className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-sky-200 dark:border-sky-800 space-y-2.5"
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

      <PersonalDetailsForm
        key={`${account.uid}:${account.roleProfilesSyncedAtIso ?? ''}:${account.avatarUrl ?? ''}`}
        initialEditing={initialEditPersonal}
        account={account}
        activePortal={activePortal}
        contactPhone={contactPhone}
        whatsappPhone={whatsappPhone}
        whatsappBusinessPhone={whatsappBusinessPhone}
        email={email}
        copiedId={copiedId}
        onCopyIdCode={() => void handleCopyIdCode()}
        onShowToast={notify}
        onChangePassword={changePassword}
        onRegisterPickers={(p) => {
          pickersRef.current = p;
        }}
        onSave={(payload) =>
          updateProfileInfo({
            displayName: payload.displayName,
            phone: payload.phone,
            whatsapp: payload.whatsapp,
            whatsappBusiness: payload.whatsappBusiness,
            email: payload.email,
            avatarUrl: payload.avatarUrl,
            vehicleBrand: payload.vehicleBrand,
            vehicleColor: payload.vehicleColor,
            vehiclePlate: payload.vehiclePlate,
            vehiclePhotoUrl: payload.vehiclePhotoUrl,
            marketName: payload.marketName,
            marketAddress: payload.marketAddress,
            marketHours: payload.marketHours,
            cityAddress: payload.cityAddress,
            workerProfession: payload.workerProfession,
            workerExperienceYears: payload.workerExperienceYears,
            workerBio: payload.workerBio,
          })
        }
      />

      {activePortal === 'worker' && (
        <WorkerPortfolioGallery uid={account.uid} editable onShowToast={notify} />
      )}

      <SubscriptionPlansCard
        account={account}
        onSelectFreeTier={(role, tier) => {
          applyTier(role, tier);
          notify('Standart paket seçildi');
        }}
        onRequestUpgrade={(target) => setPendingSubTier(target)}
      />

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          data-testid="profile-signout-btn"
          onClick={signOut}
          className="w-full min-h-11 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('auth.signOut')}</span>
        </button>

        {!confirmDeleteOpen ? (
          <button
            type="button"
            data-testid="profile-delete-account-btn"
            onClick={() => setConfirmDeleteOpen(true)}
            className="w-full min-h-11 rounded-2xl border border-rose-400/70 dark:border-rose-800/80 bg-white dark:bg-[#1A1016] hover:bg-rose-600 text-rose-700 dark:text-rose-400 hover:text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('acc.deleteAccount')}</span>
          </button>
        ) : (
          <div
            data-testid="profile-delete-confirm-box"
            className="p-4 rounded-2xl border border-rose-400 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 space-y-3"
          >
            <p className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
              Hesabınızı tamamilə silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla bilməz.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="profile-delete-cancel-btn"
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2B] text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                Ləğv et
              </button>
              <button
                type="button"
                data-testid="profile-delete-confirm-btn"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  deleteAccount();
                }}
                className="min-h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Bəli, hesabı sil
              </button>
            </div>
          </div>
        )}
      </div>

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
              whatsappBusiness: whatsappBusinessPhone,
              email,
              clearAvatar: true,
            });
            setShowAvatarActionModal(false);
            notify('Profil şəkli silindi');
          }}
          onClose={() => setShowAvatarActionModal(false)}
        />
      )}

      {showAdminModal && (
        <AdminDashboardModal
          accountUid={account.uid}
          accountType={account.accountType}
          subAdminId={account.subAdminId}
          onSwitchToUserView={() => setShowAdminModal(false)}
          onSignOut={() => void signOut()}
          onClose={() => setShowAdminModal(false)}
          onShowToast={notify}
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
