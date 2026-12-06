import { useState } from 'react';
import {
  BriefcaseBusiness,
  KeyRound,
  MapPin,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  Star,
  Store,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { JobListing, MaterialOrder } from '../../../services/worklifeStore.ts';
import { AvatarBadge } from '../../../shared/components/AvatarBadge.tsx';
import { ConfirmActionBox } from '../../../shared/components/ConfirmActionBox.tsx';
import { EmptyState } from '../../../shared/components/EmptyState.tsx';
import { JobChatModal } from '../../../shared/components/JobChatModal.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';

interface InProgressJobsModalProps {
  inProgressJobs: JobListing[];
  ordersByJobId: Record<string, MaterialOrder[]>;
  onToggleShowMarkets: (jobId: string, show: boolean) => void;
  onReopenJob: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
  onClose: () => void;
}

export function InProgressJobsModal({
  inProgressJobs,
  ordersByJobId,
  onToggleShowMarkets,
  onReopenJob,
  onCancelJob,
  onClose,
}: InProgressJobsModalProps) {
  const { t } = useI18n();
  const [confirmCancelJobId, setConfirmCancelJobId] = useState<string | null>(null);
  const [activeChatJob, setActiveChatJob] = useState<JobListing | null>(null);

  return (
    <ModalSheet
      title={`${t('emp.inProgressJobs')} (${inProgressJobs.length})`}
      icon={<BriefcaseBusiness className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-300 dark:border-amber-700"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {inProgressJobs.length === 0 ? (
        <EmptyState
          icon={<BriefcaseBusiness className="w-5 h-5" />}
          title="Hazırda icrada olan iş yoxdur"
          description="Elana usta təsdiqlədikdə burada izləyə biləcəksiniz."
        />
      ) : (
        <div className="space-y-3">
          {inProgressJobs.map((job) => {
            const approvedWorkers = job.reservations.filter(
              (r) =>
                r.status === 'approved' ||
                r.workerId === job.selectedWorkerId ||
                (job.approvedWorkerIds ?? []).includes(r.workerId)
            );
            const worker = approvedWorkers[0];
            const jobOrders = ordersByJobId[job.id] ?? [];
            const marketsShown = job.showMarketsToWorker !== false;

            const rawPhone = worker?.contactPhone;
            const telHref = buildSafeTelHref(rawPhone);
            const waHref = buildSafeWhatsAppHref(worker?.whatsappPhone || rawPhone);

            return (
              <div
                key={job.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                      #{job.jobNumber} · {t(`prof.${job.professionId}`)}
                    </span>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-1">
                      {job.title}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-teal-700 dark:text-teal-300 shrink-0">
                    {job.price} {job.currencySymbol}
                  </span>
                </div>

                {/* Handover PIN */}
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{t('emp.handoverPinLabel')}:</span>
                  </span>
                  <span className="font-mono text-sm font-black tracking-widest text-slate-900 dark:text-white">
                    {job.handoverPin}
                  </span>
                </div>

                {/* Worker(s) Details */}
                {worker && (
                  <div className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <AvatarBadge
                        name={worker.workerName}
                        avatarUrl={worker.avatarUrl}
                        verified={worker.verified}
                        sizeClassName="w-11 h-11 rounded-full"
                      />
                      <div className="flex-1 min-w-0">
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

                    {(telHref || waHref) && (
                      <div className="grid grid-cols-2 gap-1.5">
                        {telHref && (
                          <a
                            href={telHref}
                            className="min-h-9 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>Zəng et ({rawPhone})</span>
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

                    {/* Wired Market Visibility Toggle */}
                    <button
                      type="button"
                      onClick={() => setActiveChatJob(job)}
                      className="w-full min-h-9 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{t('chat.openBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleShowMarkets(job.id, !marketsShown)}
                      className={`w-full min-h-9 px-3 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        marketsShown
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5" />
                        <span>{t('emp.showMarketsToggle')}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-[10px] font-extrabold">
                        {marketsShown ? t('emp.marketsEnabled') : t('emp.marketsDisabled')}
                      </span>
                    </button>
                  </div>
                )}

                {/* Job Address */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Ustanın İşlədiyi Ünvan
                  </p>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>{job.exactAddressNote}</span>
                  </p>
                </div>

                {/* Material Orders */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <p className="text-[10.5px] font-extrabold uppercase text-amber-700 dark:text-amber-300 flex items-center gap-1">
                    <Store className="w-3.5 h-3.5" />
                    <span>Ustanın Material Sifarişləri ({jobOrders.length})</span>
                  </p>
                  {jobOrders.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Usta hələ marketdən material sifarişi verməyib.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {jobOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] space-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white truncate">
                              {ord.storeName}
                            </span>
                            <span className="font-mono font-extrabold text-amber-700 dark:text-amber-300 shrink-0">
                              {ord.totalAmount} ₼
                            </span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">{ord.itemsSummary}</p>
                          <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                            <span className="text-indigo-700 dark:text-indigo-300">
                              {ord.deliveryMethod === 'pickup'
                                ? 'Özü götürəcək'
                                : `Karqo: ${ord.courierName || 'Market kuryeri'}`}
                            </span>
                            <span className="text-emerald-700 dark:text-emerald-300">
                              {ord.status === 'delivered'
                                ? 'Təhvil alındı'
                                : ord.status === 'dispatched'
                                  ? 'Yoldadır'
                                  : ord.status === 'rejected'
                                    ? 'İmtina edildi'
                                    : 'Hazırlanır'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="space-y-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onReopenJob(job.id)}
                    className="w-full min-h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t('emp.reopenBtn')}</span>
                  </button>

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
                      <span>İcra Olunan İşi Ləğv Et</span>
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
    </ModalSheet>
  );
}
