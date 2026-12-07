import { useEffect, useMemo, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import type { Coordinates } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { JobChatModal } from '../../shared/components/JobChatModal.tsx';
import { estimateRideMinutes } from '../../services/mobilityService.ts';
import {
  confirmMaterialReceivedByWorker,
  loadMarketOrders,
  sendMaterialOrderMessage,
  subscribeWorkLifeState,
  type JobListing,
  type MaterialDeliveryMethod,
} from '../../services/worklifeStore.ts';
import { JobMobilityTransitPanel } from './components/JobMobilityTransitPanel.tsx';
import { JobPrimaryActionBar } from './components/JobPrimaryActionBar.tsx';
import { JobSummaryHeader } from './components/JobSummaryHeader.tsx';
import { WorkerCargoModal } from './components/WorkerCargoModal.tsx';
import { WorkerHandoverPinForm } from './components/WorkerHandoverPinForm.tsx';
import { WorkerMaterialOrderPicker } from './components/WorkerMaterialOrderPicker.tsx';
import { WorkerMaterialOrdersList } from './components/WorkerMaterialOrdersList.tsx';
import { ShareReceiptButton } from '../../shared/components/ShareReceiptButton.tsx';

interface WorkerJobSheetProps {
  job: JobListing;
  workerOrigin: Coordinates;
  distanceKm: number;
  durationMinutes?: number;
  currentWorkerUid: string;
  isEmployerView: boolean;
  onReserve: (job: JobListing, etaMin: number) => void;
  onSendMaterialOrder: (
    job: JobListing,
    storeId: string,
    storeName: string,
    itemsSummary: string,
    totalAmount: number,
    deliveryMethod: MaterialDeliveryMethod,
    paymentMethod: 'wallet' | 'm10' | 'gpay' | 'card' | 'cash'
  ) => void;
  onCompleteWithPin: (jobId: string, pin: string) => boolean;
  onVerifyPin?: (jobId: string, pin: string) => boolean;
  onWithdrawJob?: (jobId: string) => void;
  onClose?: () => void;
}

export function WorkerJobSheet({
  job,
  workerOrigin,
  distanceKm,
  durationMinutes,
  currentWorkerUid,
  isEmployerView,
  onReserve,
  onSendMaterialOrder,
  onCompleteWithPin,
  onVerifyPin,
  onWithdrawJob,
  onClose,
}: WorkerJobSheetProps) {
  const { t } = useI18n();
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [showJobChatModal, setShowJobChatModal] = useState(false);
  const [ordersVersion, setOrdersVersion] = useState(0);

  const jobOrders = useMemo(() => {
    void ordersVersion;
    return loadMarketOrders().filter((o) => o.jobId === job.id);
  }, [job.id, ordersVersion]);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setOrdersVersion((v) => v + 1);
    });
  }, []);

  const myReservation = job.reservations.find((r) => r.workerId === currentWorkerUid);
  const isApprovedForMe =
    (job.status === 'assigned' && job.selectedWorkerId === currentWorkerUid) ||
    Boolean(job.approvedWorkerIds?.includes(currentWorkerUid)) ||
    myReservation?.status === 'approved';
  const etaMinutes = durationMinutes ?? estimateRideMinutes(distanceKm);
  const activeCargoOrders = jobOrders.filter(
    (o) =>
      (o.status === 'dispatched' || o.status === 'courier_delivered') &&
      o.deliveryMethod !== 'pickup'
  );

  const handleConfirmReceived = (orderId: string) => {
    confirmMaterialReceivedByWorker(orderId, currentWorkerUid);
    setOrdersVersion((v) => v + 1);
  };

  return (
    <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
      {!isEmployerView && (
        <JobPrimaryActionBar
          job={job}
          etaMinutes={etaMinutes}
          isApprovedForMe={isApprovedForMe}
          myReservation={myReservation}
          onReserve={onReserve}
          onWithdrawJob={onWithdrawJob}
          onClose={onClose}
        />
      )}

      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <JobSummaryHeader
            job={job}
            distanceKm={distanceKm}
            etaMinutes={etaMinutes}
            canSeeExactAddress={isApprovedForMe || isEmployerView}
          />
        </div>
        <ShareReceiptButton
          receipt={{
            id: `wrk_job_${job.id}`,
            kind: 'job',
            title: `Sifariş #${job.jobNumber}`,
            subtitle: job.title,
            lines: [
              { label: 'Məbləğ', value: `${job.price} ${job.currencySymbol}` },
              { label: 'Ünvan', value: isApprovedForMe || isEmployerView ? job.exactAddressNote : 'Gizli' },
              { label: 'Məsafə', value: `${distanceKm} km (~${etaMinutes} dəq)` },
            ],
            timestampIso: job.createdAtIso,
          }}
        />
      </div>

      {isApprovedForMe && !isEmployerView && (
        <div className="space-y-3 pt-1">
          <JobMobilityTransitPanel
            workerOrigin={workerOrigin}
            jobCoords={job.exactCoords}
            jobNumber={job.jobNumber}
            jobTitle={job.title}
            distanceKm={distanceKm}
          />

          <button
            type="button"
            onClick={() => setShowJobChatModal(true)}
            className="w-full min-h-9 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t('chat.openBtn')}</span>
          </button>

          <WorkerMaterialOrderPicker job={job} onSendMaterialOrder={onSendMaterialOrder} />

          <WorkerMaterialOrdersList
            jobOrders={jobOrders}
            onOpenCargoModal={() => setShowCargoModal(true)}
            onConfirmReceived={handleConfirmReceived}
          />

          <WorkerHandoverPinForm
            key={job.id}
            jobId={job.id}
            demoPinHint={job.handoverPin}
            onVerifyPin={onVerifyPin}
            onCompleteWithPin={onCompleteWithPin}
          />
        </div>
      )}

      {showJobChatModal && (
        <JobChatModal
          threadId={`job_chat_${job.id}`}
          title={`#${job.jobNumber}`}
          senderId={currentWorkerUid}
          senderName={myReservation?.workerName || 'Usta'}
          senderRole="worker"
          onClose={() => setShowJobChatModal(false)}
        />
      )}

      {showCargoModal && (
        <WorkerCargoModal
          job={job}
          orders={activeCargoOrders}
          onSendMessage={(orderId, text) => {
            sendMaterialOrderMessage(orderId, 'worker', text);
            setOrdersVersion((v) => v + 1);
          }}
          onConfirmReceived={(orderId) => {
            handleConfirmReceived(orderId);
            setShowCargoModal(false);
          }}
          onClose={() => setShowCargoModal(false)}
        />
      )}
    </div>
  );
}
