import { useState } from 'react';
import {
  BellRing,
  BriefcaseBusiness,
  KeyRound,
  MapPin,
  MessageCircle,
  MessageSquare,
  PackageCheck,
  PhoneCall,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { formatJobPrice, type JobListing, type MaterialOrder } from '../../../services/worklifeStore.ts';
import { AvatarBadge } from '../../../shared/components/AvatarBadge.tsx';
import { ConfirmActionBox } from '../../../shared/components/ConfirmActionBox.tsx';
import { EmptyState } from '../../../shared/components/EmptyState.tsx';
import { JobChatModal } from '../../../shared/components/JobChatModal.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { ShareReceiptButton } from '../../../shared/components/ShareReceiptButton.tsx';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';

interface InProgressJobsModalProps {
  selectedJobId?: string | null;
  inline?: boolean;
  inProgressJobs: JobListing[];
  ordersByJobId: Record<string, MaterialOrder[]>;
  onToggleShowMarkets: (jobId: string, show: boolean) => void;
  onAcknowledgeWorkerArrival?: (jobId: string) => void;
  onReopenJob?: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
  onClose: () => void;
}

export function InProgressJobsModal({
  selectedJobId,
  inline = false,
  inProgressJobs,
  ordersByJobId,
  onToggleShowMarkets,
  onAcknowledgeWorkerArrival,
  onCancelJob,
  onClose,
}: InProgressJobsModalProps) {
  const { t } = useI18n();
  const [confirmCancelJobId, setConfirmCancelJobId] = useState<string | null>(null);
  const [activeChatJob, setActiveChatJob] = useState<JobListing | null>(null);

  const visibleJobs = selectedJobId
    ? inProgressJobs.filter((j) => j.id === selectedJobId)
    : inProgressJobs;

  const modalTitle =
    visibleJobs.length === 1
      ? `İş #${visibleJobs[0].jobNumber} · ${visibleJobs[0].title}`
      : `${t('emp.inProgressJobs')} (${visibleJobs.length})`;

  const contentBody = (
    <>
      {visibleJobs.length === 0 ? (
        <EmptyState
          icon={<BriefcaseBusiness className="w-5 h-5" />}
          title="Hazırda icrada olan iş yoxdur"
          description="Elana usta təsdiqlədikdə burada izləyə biləcəksiniz."
        />
      ) : (
        <div className="space-y-3">
          {visibleJobs.map((job) => {
            const approvedWorkers = job.reservations.filter(
              (r) =>
                r.status === 'approved' ||
                r.workerId === job.selectedWorkerId ||
                (job.approvedWorkerIds ?? []).includes(r.workerId)
            );
            const worker = approvedWorkers[0];
            // Strictly isolated orders ONLY belonging to this job.id
            const jobOrders = ordersByJobId[job.id] ?? [];
            const marketsShown = job.showMarketsToWorker !== false;
            const formattedPrice = formatJobPrice(job, t('emp.priceNegotiable'));
            const hasUnackArrival = Boolean(job.workerArrivedAtIso) && !job.employerAckArrivalAtIso;

            const uniqueMarkets = Array.from(
              new Map(
                jobOrders.map((o) => [
                  o.storeId,
                  { storeId: o.storeId, storeName: o.storeName, status: o.status },
                ])
              ).values()
            );

            const courierDeliveries = jobOrders.filter(
              (o) => o.deliveryMethod !== 'pickup' && Boolean(o.courierName)
            );

            const rawPhone = worker?.contactPhone;
            const telHref = buildSafeTelHref(rawPhone);
            const waHref = buildSafeWhatsAppHref(worker?.whatsappPhone || rawPhone);

            return (
              <div
                key={job.id}
                data-testid={`isolated-inprogress-job-${job.id}`}
                className="space-y-3"
              >
                {/* Section 1: Job Info, Address & Unique Verification PIN */}
                <div
                  data-testid="inprog-section-job"
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                        #{job.jobNumber} · {t(`prof.${job.professionId}`)}
                      </span>
                      <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                        {t('emp.jobInProgressBtn')}
                      </span>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-1">
                        {job.title}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{job.exactAddressNote}</span>
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <ShareReceiptButton
                        receipt={{
                          id: `inprog_job_${job.id}`,
                          kind: 'job',
                          title: `İş Qəbzi #${job.jobNumber}`,
                          subtitle: job.title,
                          lines: [
                            { label: 'Ünvan', value: job.exactAddressNote },
                            { label: 'Məbləğ', value: formattedPrice },
                            { label: 'Təsdiq PİN', value: job.handoverPin },
                            { label: 'Usta', value: worker?.workerName ?? 'Təyin edilib' },
                          ],
                          timestampIso: job.createdAtIso,
                        }}
                      />
                      <span className="font-mono text-xs font-extrabold text-teal-700 dark:text-teal-300">
                        {formattedPrice}
                      </span>
                    </div>
                  </div>

                  {hasUnackArrival && onAcknowledgeWorkerArrival && (
                    <button
                      type="button"
                      data-testid={`inprog-worker-arrived-alert-${job.id}`}
                      onClick={() => onAcknowledgeWorkerArrival(job.id)}
                      className="wl-alert-blink w-full min-h-10 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BellRing className="w-4 h-4 shrink-0" />
                      <span>{t('emp.workerArrivedFlashingBtn')}</span>
                    </button>
                  )}

                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{t('emp.handoverPinLabel')}:</span>
                    </span>
                    <span className="font-mono text-sm font-black tracking-widest text-slate-900 dark:text-white">
                      {job.handoverPin}
                    </span>
                  </div>
                </div>

                {/* Section 2: Worker Details */}
                {worker && (
                  <div
                    data-testid="inprog-section-worker"
                    className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarBadge
                          name={worker.workerName}
                          avatarUrl={worker.avatarUrl}
                          verified={worker.verified}
                          sizeClassName="w-10 h-10 rounded-full"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {worker.workerName}
                              {approvedWorkers.length > 1
                                ? ` (+${approvedWorkers.length - 1} usta)`
                                : ''}
                            </p>
                            {worker.verified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
                            <span>{t(`prof.${worker.professionId}`)}</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {worker.rating.toFixed(1)}
                            </span>
                            <span>~{worker.etaMinutes} dəq</span>
                          </div>
                        </div>
                      </div>
                      <ShareReceiptButton
                        receipt={{
                          id: `inprog_wrk_${job.id}_${worker.workerId}`,
                          kind: 'worker',
                          title: `Usta Kartı · #${job.jobNumber}`,
                          subtitle: worker.workerName,
                          lines: [
                            { label: 'Peşə', value: t(`prof.${worker.professionId}`) },
                            { label: 'Reytinq', value: `${worker.rating.toFixed(1)} ⭐` },
                            { label: 'Telefon', value: rawPhone ?? 'Gizli' },
                          ],
                          timestampIso: worker.reservedAtIso,
                        }}
                      />
                    </div>

                    {(telHref || waHref) && (
                      <div className="grid grid-cols-2 gap-1.5">
                        {telHref && (
                          <a
                            href={telHref}
                            className="min-h-9 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>Zəng ({rawPhone})</span>
                          </a>
                        )}
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noreferrer"
                            className="min-h-9 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveChatJob(job)}
                        className="min-h-9 px-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{t('chat.openBtn')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleShowMarkets(job.id, !marketsShown)}
                        className={`min-h-9 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          marketsShown
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Store className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t('emp.showMarketsToggle')}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Section 3: Contacted Markets List for THIS job */}
                <div
                  data-testid="inprog-section-markets"
                  className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1.5"
                >
                  <p className="text-[10.5px] font-extrabold uppercase text-amber-700 dark:text-amber-300 flex items-center gap-1">
                    <Store className="w-3.5 h-3.5" />
                    <span>Əlaqəyə Girilən Marketlər ({uniqueMarkets.length})</span>
                  </p>
                  {uniqueMarkets.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bu iş üzrə hələ marketlə əlaqə yaradılmayıb.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {uniqueMarkets.map((mkt) => (
                        <div
                          key={mkt.storeId}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-[11px]"
                        >
                          <span className="font-bold text-slate-900 dark:text-white">
                            {mkt.storeName}
                          </span>
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            Aktiv
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Section 4: Accepted / Ordered Materials for THIS job */}
                <div
                  data-testid="inprog-section-materials"
                  className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1.5"
                >
                  <p className="text-[10.5px] font-extrabold uppercase text-teal-700 dark:text-teal-300 flex items-center gap-1">
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>Mallar və Sifarişlər ({jobOrders.length})</span>
                  </p>
                  {jobOrders.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bu iş üzrə material sifarişi yoxdur.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {jobOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white truncate">
                              {ord.storeName}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="font-mono font-extrabold text-amber-700 dark:text-amber-300">
                                {ord.totalAmount} ₼
                              </span>
                              <ShareReceiptButton
                                receipt={{
                                  id: `mat_${ord.id}`,
                                  kind: 'order',
                                  title: `Material Çeki #${ord.jobNumber}`,
                                  subtitle: ord.storeName,
                                  lines: [
                                    { label: 'Mallar', value: ord.itemsSummary },
                                    { label: 'Məbləğ', value: `${ord.totalAmount} ₼` },
                                    { label: 'Status', value: ord.status },
                                  ],
                                  timestampIso: ord.createdAtIso,
                                }}
                              />
                            </div>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">{ord.itemsSummary}</p>
                          <span className="inline-block text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            {ord.status === 'delivered'
                              ? 'Usta təhvil aldı'
                              : ord.status === 'courier_delivered'
                                ? 'Kuryer təhvil verdi'
                                : ord.status === 'dispatched'
                                  ? 'Yoldadır'
                                  : ord.status === 'rejected'
                                    ? 'İmtina edildi'
                                    : 'Hazırlanır'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Section 5: Couriers Delivering Materials for THIS job */}
                <div
                  data-testid="inprog-section-couriers"
                  className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1.5"
                >
                  <p className="text-[10.5px] font-extrabold uppercase text-sky-700 dark:text-sky-300 flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5" />
                    <span>Malları Gətirən Kuryerlər ({courierDeliveries.length})</span>
                  </p>
                  {courierDeliveries.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bu iş üçün hələ kuryer təyin edilməyib.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {courierDeliveries.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-2 rounded-lg bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <p className="font-extrabold text-slate-900 dark:text-white truncate">
                              {ord.courierName}
                            </p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                              {ord.courierVehicle || 'Kuryer'} · {ord.storeName}
                            </p>
                            {ord.courierPhone && (
                              <p className="text-[10px] text-sky-700 dark:text-sky-300">
                                {ord.courierPhone}
                              </p>
                            )}
                          </div>
                          <ShareReceiptButton
                            receipt={{
                              id: `cour_${ord.id}`,
                              kind: 'courier',
                              title: `Kuryer Məlumatı #${ord.jobNumber}`,
                              subtitle: ord.courierName || 'Kuryer',
                              lines: [
                                { label: 'Market', value: ord.storeName },
                                { label: 'Nəqliyyat', value: ord.courierVehicle || '-' },
                                { label: 'Telefon', value: ord.courierPhone || '-' },
                                { label: 'QR', value: ord.courierQrCode || '-' },
                              ],
                              timestampIso: ord.qrScannedAtIso || ord.createdAtIso,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions: Only explicit Employer cancellation or Worker withdrawal ends an active job */}
                <div className="space-y-1.5 pt-0.5">
                  {confirmCancelJobId === job.id ? (
                    <ConfirmActionBox
                      promptText="Buna əminsiniz?"
                      confirmText="Bəli, ləğv et"
                      cancelText="Xeyr"
                      confirmTestId="confirm-cancel-inprogress-btn"
                      onConfirm={() => {
                        setConfirmCancelJobId(null);
                        onCancelJob(job.id);
                      }}
                      onCancel={() => setConfirmCancelJobId(null)}
                    />
                  ) : (
                    <button
                      type="button"
                      data-testid="cancel-inprogress-job-btn"
                      onClick={() => setConfirmCancelJobId(job.id)}
                      className="w-full min-h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Ləğv et</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeChatJob && (
        <JobChatModal
          threadId={`job_chat_${activeChatJob.id}`}
          title={`#${activeChatJob.jobNumber}`}
          senderId={activeChatJob.employerId}
          senderName={activeChatJob.employerName}
          senderRole="employer"
          onClose={() => setActiveChatJob(null)}
        />
      )}
    </>
  );

  if (inline) {
    return (
      <div
        data-testid="inline-inprogress-jobs-panel"
        className="space-y-3"
      >
        <div
          data-testid="inprogress-section-header"
          className="px-3.5 py-2.5 rounded-2xl bg-amber-400 text-slate-950 font-display text-sm font-extrabold flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            <BriefcaseBusiness className="w-4 h-4 shrink-0" />
            <span className="truncate">{t('emp.inProgressJobs')}</span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-950 text-amber-300 font-mono text-xs shrink-0">
            {visibleJobs.length}
          </span>
        </div>
        {contentBody}
      </div>
    );
  }

  return (
    <ModalSheet
      title={modalTitle}
      icon={<BriefcaseBusiness className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-300 dark:border-amber-700"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {contentBody}
    </ModalSheet>
  );
}
