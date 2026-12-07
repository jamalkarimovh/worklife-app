import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, MessageSquare, Navigation } from 'lucide-react';
import type { Coordinates } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { JobChatModal } from '../../shared/components/JobChatModal.tsx';
import {
  buildExternalAppLaunchPayload,
  launchExternalTransportApp,
} from '../../services/externalAppLauncher.ts';
import { estimateRideMinutes } from '../../services/mobilityService.ts';
import {
  confirmMaterialReceivedByWorker,
  formatJobPrice,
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
  onMarkArrived?: (jobId: string) => void;
  onOpenMaterialOrderInMenu?: (job: JobListing) => void;
  onNavigateToAddress?: (job: JobListing) => void;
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
  onMarkArrived,
  onOpenMaterialOrderInMenu,
  onNavigateToAddress,
  onWithdrawJob,
  onClose,
}: WorkerJobSheetProps) {
  const { t } = useI18n();
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [showJobChatModal, setShowJobChatModal] = useState(false);
  const [showNavOptions, setShowNavOptions] = useState(false);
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
          onMarkArrived={onMarkArrived}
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
              { label: 'Məbləğ', value: formatJobPrice(job, t('emp.priceNegotiable')) },
              { label: 'Ünvan', value: isApprovedForMe || isEmployerView ? job.exactAddressNote : 'Gizli' },
              { label: 'Məsafə', value: `${distanceKm} km (~${etaMinutes} dəq)` },
            ],
            timestampIso: job.createdAtIso,
          }}
        />
      </div>

      {isApprovedForMe && !isEmployerView && (
        <div className="space-y-3 pt-1">
          {!job.workerArrivedAtIso && (
            <>
              <button
                type="button"
                data-testid={`worker-go-to-address-btn-${job.id}`}
                onClick={() => {
                  setShowNavOptions((v) => !v);
                  onNavigateToAddress?.(job);
                }}
                className="w-full min-h-10 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Navigation className="w-4 h-4 shrink-0" />
                <span>{t('worker.goToAddressBtn')}</span>
              </button>

              {showNavOptions && (() => {
                const gmapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${workerOrigin.lat.toFixed(5)},${workerOrigin.lng.toFixed(5)}&destination=${job.exactCoords.lat.toFixed(5)},${job.exactCoords.lng.toFixed(5)}&travelmode=driving`;
                const wazeNav = buildExternalAppLaunchPayload('waze', workerOrigin, job.exactCoords, job.exactAddressNote);
                const boltNav = buildExternalAppLaunchPayload('bolt', workerOrigin, job.exactCoords, job.exactAddressNote);
                return (
                  <div
                    data-testid={`worker-navigation-options-${job.id}`}
                    className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2"
                  >
                    <p className="text-[11px] font-bold text-teal-900 dark:text-teal-200">
                      {job.exactAddressNote} ({job.exactCoords.lat.toFixed(4)}, {job.exactCoords.lng.toFixed(4)})
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      <a
                        href={gmapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-8 px-2 rounded-lg bg-teal-600 text-white text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{t('worker.openGoogleMaps')}</span>
                      </a>
                      <a
                        href={wazeNav.webUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => launchExternalTransportApp(e, wazeNav, currentWorkerUid)}
                        className="min-h-8 px-2 rounded-lg bg-sky-600 text-white text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>{t('deliv.openWaze')}</span>
                      </a>
                      <a
                        href={boltNav.webUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => launchExternalTransportApp(e, boltNav, currentWorkerUid)}
                        className="min-h-8 px-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>{t('map.boltBtn')}</span>
                      </a>
                    </div>
                  </div>
                );
              })()}

              <JobMobilityTransitPanel
                workerOrigin={workerOrigin}
                jobCoords={job.exactCoords}
                jobNumber={job.jobNumber}
                jobTitle={job.title}
                distanceKm={distanceKm}
              />
            </>
          )}

          <button
            type="button"
            onClick={() => setShowJobChatModal(true)}
            className="w-full min-h-9 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t('chat.openBtn')}</span>
          </button>

          <WorkerMaterialOrderPicker
            job={job}
            onRequestOpenInMenu={onOpenMaterialOrderInMenu}
            onSendMaterialOrder={onSendMaterialOrder}
          />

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
