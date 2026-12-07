import { CheckCircle2, Truck } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { MaterialOrder } from '../../../services/worklifeStore.ts';
import { ShareReceiptButton } from '../../../shared/components/ShareReceiptButton.tsx';

interface WorkerMaterialOrdersListProps {
  jobOrders: MaterialOrder[];
  onOpenCargoModal: () => void;
  onConfirmReceived: (orderId: string) => void;
}

export function WorkerMaterialOrdersList({
  jobOrders,
  onOpenCargoModal,
  onConfirmReceived,
}: WorkerMaterialOrdersListProps) {
  const { t } = useI18n();
  const activeCargoOrders = jobOrders.filter(
    (o) =>
      (o.status === 'dispatched' || o.status === 'courier_delivered') &&
      o.deliveryMethod !== 'pickup'
  );

  return (
    <div className="space-y-2">
      {activeCargoOrders.length > 0 && (
        <button
          type="button"
          onClick={onOpenCargoModal}
          aria-label={t('map.cargoOnWay')}
          className="w-full min-h-10 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center justify-between gap-2 shadow-sm cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-slate-900 animate-pulse" />
            <span>{t('map.cargoOnWay')}</span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-950 text-amber-300 text-[10px] font-mono">
            {activeCargoOrders.length}
          </span>
        </button>
      )}

      {jobOrders.length > 0 && (
        <div className="space-y-1.5">
          {jobOrders.map((ord) => {
            const canWorkerConfirm =
              ord.status === 'courier_delivered' ||
              (ord.deliveryMethod === 'pickup' && ord.status === 'dispatched');
            const waitingCourierHandover =
              ord.status === 'dispatched' && ord.deliveryMethod !== 'pickup';

            return (
              <div
                key={ord.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white truncate">
                    {ord.storeName}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                      {ord.totalAmount} ₼
                    </span>
                    <ShareReceiptButton
                      receipt={{
                        id: `w_ord_${ord.id}`,
                        kind: 'order',
                        title: `Material Çeki #${ord.jobNumber}`,
                        subtitle: ord.storeName,
                        lines: [
                          { label: 'Mallar', value: ord.itemsSummary },
                          { label: 'Məbləğ', value: `${ord.totalAmount} ₼` },
                          { label: 'Kuryer', value: ord.courierName || 'Özüm götürürəm' },
                        ],
                        timestampIso: ord.createdAtIso,
                      }}
                    />
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{ord.itemsSummary}</p>

                {ord.messages.length > 0 && (
                  <div className="p-1.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700 space-y-0.5 max-h-20 overflow-y-auto">
                    {ord.messages.slice(-3).map((m, i) => (
                      <p key={i} className="text-[10px] text-slate-600 dark:text-slate-300">
                        <strong className="uppercase">[{m.sender}]</strong> {m.text}{' '}
                        <span className="text-slate-400">{m.time}</span>
                      </p>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    {ord.deliveryMethod === 'pickup'
                      ? 'Özüm götürəcəm'
                      : `Kuryer: ${ord.courierName || 'Gözlənilir'}`}
                  </span>
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                    {ord.status === 'delivered'
                      ? 'Təhvil alındı'
                      : ord.status === 'courier_delivered'
                        ? 'Kuryer ustaya təhvil verdi'
                        : ord.status === 'dispatched' && ord.courierPickedUpAtIso
                          ? 'Kuryer malı götürdü · Yolda'
                          : ord.status === 'dispatched'
                            ? 'Yoldadır'
                            : ord.status === 'rejected'
                              ? 'İmtina edildi'
                              : 'Hazırlanır'}
                  </span>
                </div>

                {(canWorkerConfirm || waitingCourierHandover) && (
                  <div className="space-y-1">
                    {waitingCourierHandover && (
                      <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        {ord.courierPickedUpAtIso
                          ? 'Kuryer malı marketdən götürdü · Çatdırıb “Təhvil verdim” basdıqdan sonra aktivləşəcək'
                          : 'Kuryer malı təhvil verib təsdiqlədikdən sonra aktivləşəcək'}
                      </p>
                    )}
                    <button
                      type="button"
                      data-testid={`worker-confirm-received-${ord.id}`}
                      disabled={!canWorkerConfirm}
                      onClick={() => canWorkerConfirm && onConfirmReceived(ord.id)}
                      className={`w-full min-h-9 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 ${
                        canWorkerConfirm
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('map.workerConfirmReceived')}</span>
                    </button>
                  </div>
                )}

                {ord.status === 'delivered' && ord.workerReceivedAtIso && (
                  <p className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Materialı təhvil aldığınızı təsdiqlədiniz</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
