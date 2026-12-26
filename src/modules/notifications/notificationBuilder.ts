import type { PortalId } from '../../core/countryConfig.ts';
import type { MainTab } from '../../components/layout/BottomNav.tsx';
import {
  filterVisibleCalloutsForCourier,
  formatJobPrice,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
  type WalletState,
} from '../../services/worklifeStore.ts';
import type { AccountSubView, MenuSubView } from '../menu/MenuProfileModules.tsx';

export type NotificationTarget =
  | { tab: Extract<MainTab, 'map'> }
  | { tab: Extract<MainTab, 'operations'> }
  | { tab: Extract<MainTab, 'menu'>; subView: MenuSubView }
  | { tab: Extract<MainTab, 'profile'>; subView: AccountSubView }
  | { tab: 'market_chat'; orderId: string };

export interface WorkLifeNotification {
  id: string;
  category: 'job' | 'market' | 'courier' | 'wallet';
  targetRole: PortalId;
  targetUserId?: string;
  title: string;
  summary: string;
  details: string[];
  timeIso: string;
  target: NotificationTarget;
  ctaLabel: string;
  marketChatOrderId?: string;
  marketOrderId?: string;
  marketAcceptOrderId?: string;
  marketAcceptWorkerName?: string;
}

export function buildWorkLifeNotifications(params: {
  jobs: JobListing[];
  marketOrders: MaterialOrder[];
  callouts: CourierCallout[];
  wallet: WalletState;
  activePortal?: PortalId;
  userUid?: string;
}): WorkLifeNotification[] {
  const list: WorkLifeNotification[] = [];

  for (const job of params.jobs) {
    const pendingCount = job.reservations.filter((r) => r.status === 'pending').length;
    const crewInfo = formatJobPrice(job);

    const jobStatusLabel =
      job.status === 'completed'
        ? 'Tamamlandı'
        : job.status === 'assigned'
          ? 'Usta təsdiqləndi (İcrada)'
          : job.status === 'cancelled'
            ? 'Ləğv edildi'
            : 'Xəritədə aktivdir';

    list.push({
      id: `notif-job-${job.id}`,
      category: 'job',
      targetRole: 'employer',
      targetUserId: job.employerId,
      title: `Elan #${job.jobNumber} · ${crewInfo}`,
      summary: job.title,
      details: [
        `Status: ${jobStatusLabel}`,
        `Ünvan: ${job.exactAddressNote}`,
        `Ödəniş üsulu: ${job.paymentMethod.toUpperCase()}`,
        `Gözləyən usta müraciəti: ${pendingCount}`,
        ...(job.workerRatingGiven ? [`Verilən qiymət: ${job.workerRatingGiven}/5 ulduz`] : []),
      ],
      timeIso: job.ratedAtIso || job.cancelledAtIso || job.createdAtIso,
      target: { tab: 'map' },
      ctaLabel: 'Xəritədə Aç',
    });

    if (job.workerArrivedAtIso && !job.employerAckArrivalAtIso) {
      list.push({
        id: `notif-arrived-${job.id}`,
        category: 'job',
        targetRole: 'employer',
        targetUserId: job.employerId,
        title: `Usta artıq ünvana çatdı · #${job.jobNumber}`,
        summary: `${job.title} üzrə təyin edilən usta ünvana çatdığını bildirdi.`,
        details: [
          `Elan: #${job.jobNumber} — ${job.title}`,
          `Ünvan: ${job.exactAddressNote}`,
        ],
        timeIso: job.workerArrivedAtIso,
        target: { tab: 'menu', subView: 'in_progress_jobs' },
        ctaLabel: 'İcraya Bax',
      });
    }

    if (job.withdrawnAtIso && job.lastWithdrawnWorkerName) {
      list.push({
        id: `notif-withdrawn-${job.id}-${job.withdrawnAtIso}`,
        category: 'job',
        targetRole: 'employer',
        targetUserId: job.employerId,
        title: `Usta sifarişdən imtina etdi · #${job.jobNumber}`,
        summary: `${job.lastWithdrawnWorkerName} təsdiqlənmiş işdən imtina etdi. Elan yenidən xəritəyə açıldı.`,
        details: [
          `Elan: #${job.jobNumber} — ${job.title}`,
          `İmtina edən usta: ${job.lastWithdrawnWorkerName}`,
          `Status: Yenidən xəritədə açıqdır`,
        ],
        timeIso: job.withdrawnAtIso,
        target: { tab: 'map' },
        ctaLabel: 'Xəritədə Aç',
      });
    }

    if (job.status === 'completed' && !job.workerRatingGiven) {
      list.push({
        id: `notif-rate-${job.id}`,
        category: 'job',
        targetRole: 'employer',
        targetUserId: job.employerId,
        title: `Ulduz dəyərləndirməsi gözlənilir · #${job.jobNumber}`,
        summary: 'İş tamamlandı! Ustaya 1–5 ulduz və rəy verin.',
        details: [
          `Elan: #${job.jobNumber} — ${job.title}`,
          'Menyu → Rəylər bölməsindən ustaya ulduz və rəy verə bilərsiniz.',
        ],
        timeIso: job.completedAtIso || job.createdAtIso,
        target: { tab: 'menu', subView: 'reviews' },
        ctaLabel: 'Rəylərdə Dəyərləndir',
      });
    }

    if (job.status === 'completed' && job.selectedWorkerId) {
      list.push({
        id: `notif-worker-completed-${job.id}`,
        category: 'job',
        targetRole: 'worker',
        targetUserId: job.selectedWorkerId,
        title: `İş Tamamlandı · #${job.jobNumber}`,
        summary: `${job.title} (${crewInfo}) uğurla tamamlandı.`,
        details: [
          `Elan: #${job.jobNumber} — ${job.title}`,
          `Ünvan: ${job.exactAddressNote}`,
          `Məbləğ: ${crewInfo}`,
        ],
        timeIso: job.completedAtIso || job.createdAtIso,
        target: { tab: 'menu', subView: 'history' },
        ctaLabel: 'Tarixçədə Bax',
      });
    }

    for (const res of job.reservations) {
      const statusText =
        res.status === 'approved'
          ? 'Qəbul edildi'
          : res.status === 'rejected'
            ? 'Rədd edildi'
            : 'Rezerv göndərdi (Təsdiq gözləyir)';

      const isForEmployer = res.status === 'pending';

      list.push({
        id: `notif-res-${job.id}-${res.workerId}-${res.status}`,
        category: 'job',
        targetRole: isForEmployer ? 'employer' : 'worker',
        targetUserId: isForEmployer ? job.employerId : res.workerId,
        title: `${res.workerName} · Elan #${job.jobNumber}`,
        summary: `${res.workerName} elana ${statusText.toLowerCase()}.`,
        details: [
          `Elan: #${job.jobNumber} — ${job.title}`,
          `Usta: ${res.workerName} (${res.rating.toFixed(1)}★ · ${res.completedJobs} iş)`,
          `Çatma vaxtı: ~${res.etaMinutes} dəq`,
          `Ünvan: ${job.exactAddressNote}`,
        ],
        timeIso: res.reservedAtIso,
        target: { tab: 'map' },
        ctaLabel: 'Elana Keç',
      });
    }
  }

  for (const ord of params.marketOrders) {
    const deliveryLabel = ord.deliveryMethod === 'pickup' ? 'Özüm götürəcəm' : 'Çatdırılma';
    const orderStatusLabel =
      ord.status === 'delivered'
        ? 'Kuryer malı təhvil verdi və Usta malı təhvil aldı!'
        : ord.status === 'courier_delivered'
          ? 'Kuryer ustaya təhvil verdi — Ustanın təsdiqi gözlənilir'
          : ord.status === 'dispatched' && ord.courierPickedUpAtIso
            ? 'Kuryer marketdən malı götürdü — Canlı izləmə aktivdir'
            : ord.status === 'dispatched'
              ? 'Yoldadır / Göndərildi'
              : ord.status === 'employer_approved'
                ? 'Market təsdiqlədi (Hazırlanır)'
                : ord.status === 'rejected'
                  ? 'İmtina edildi'
                  : 'Market təsdiqi gözlənilir';

    if (ord.status === 'delivered') {
      list.push({
        id: `notif-mkt-delivered-${ord.id}`,
        category: 'market',
        targetRole: 'market',
        title: `Təhvil-Təslim Tamamlandı · #${ord.jobNumber}`,
        summary: `Kuryer (${ord.courierName || 'Kuryer'}) təhvil verdi və Usta (${ord.workerName}) malı təhvil aldı.`,
        details: [
          `Mağaza: ${ord.storeName}`,
          `Usta: ${ord.workerName}`,
          `Mallar: ${ord.itemsSummary} (${ord.totalAmount} ₼)`,
          'Status: Hər iki tərəf təhvil-təslimi təsdiqlədi',
        ],
        timeIso: ord.workerReceivedAtIso || ord.createdAtIso,
        target: { tab: 'menu', subView: 'market_archive' },
        ctaLabel: 'Tarixçədə Bax',
      });

      if (ord.deliveryMethod !== 'pickup') {
        list.push({
          id: `notif-courier-delivered-${ord.id}`,
          category: 'courier',
          targetRole: 'delivery',
          title: `Çatdırılma Tamamlandı · #${ord.jobNumber}`,
          summary: `${ord.storeName} → ${ord.workerName} (${ord.itemsSummary})`,
          details: [
            `Mağaza: ${ord.storeName}`,
            `Usta: ${ord.workerName}`,
            ...(ord.jobAddress ? [`Ünvan: ${ord.jobAddress}`] : []),
            `Mallar: ${ord.itemsSummary} (${ord.totalAmount} ₼)`,
            'Status: Çatdırılma tamamlandı',
          ],
          timeIso: ord.workerReceivedAtIso || ord.qrScannedAtIso || ord.createdAtIso,
          target: { tab: 'menu', subView: 'history' },
          ctaLabel: 'Tarixçədə Bax',
        });
      }
    }

    const orderTargetRole: PortalId =
      ord.status === 'requested' ? 'market' : 'worker';

    // Emit Market notification when an order is rejected/cancelled (so Market sees it & can dismiss with X)
    if (ord.status === 'rejected') {
      list.push({
        id: `notif-mkt-rejected-${ord.id}`,
        category: 'market',
        targetRole: 'market',
        title: `Sifariş ləğv edildi · ${ord.workerName} (#${ord.jobNumber})`,
        summary: ord.rejectionReason || 'Usta sifarişi ləğv etdi.',
        details: [
          `Mağaza: ${ord.storeName}`,
          `Usta: ${ord.workerName}`,
          `Səbəb: ${ord.rejectionReason || 'Usta sifarişi ləğv etdi.'}`,
        ],
        timeIso: ord.updatedAtIso || ord.createdAtIso,
        target: { tab: 'operations' },
        ctaLabel: 'Əməliyyatlarda Bax',
      });
    }

    // Item #26: When a market rejects the worker, hide that market's notifications from the worker
    if (orderTargetRole === 'worker' && ord.status === 'rejected') {
      continue;
    }

    const isMarketContactRequest =
      orderTargetRole === 'market' && ord.status === 'requested';
    const isMarketContactApproved =
      orderTargetRole === 'worker' &&
      (ord.status === 'employer_approved' || ord.status === 'dispatched');

    list.push({
      id: `notif-ord-${ord.id}-${ord.status}`,
      category: 'market',
      targetRole: orderTargetRole,
      targetUserId: orderTargetRole === 'worker' ? ord.workerId : undefined,
      title: isMarketContactApproved
        ? `Market əlaqəni təsdiqlədi · ${ord.storeName}`
        : isMarketContactRequest
          ? `Yeni əlaqə sorğusu · ${ord.workerName} (#${ord.jobNumber})`
          : `Market Sifarişi #${ord.jobNumber} · ${ord.storeName}`,
      summary: isMarketContactApproved
        ? `${ord.storeName} əlaqə sorğunuzu təsdiqlədi. İndi marketlə birbaşa chat aça bilərsiniz.`
        : isMarketContactRequest
          ? `${ord.workerName} sizinlə əlaqəyə girmək istəyir: ${ord.itemsSummary}`
          : `${ord.itemsSummary} (${ord.totalAmount} ₼)`,
      details: [
        `Mağaza: ${ord.storeName}`,
        `Usta: ${ord.workerName}`,
        `Çatdırılma növü: ${deliveryLabel}`,
        ...(ord.jobAddress ? [`İş ünvanı: ${ord.jobAddress}`] : []),
        ...(ord.courierName ? [`Kuryer: ${ord.courierName} (${ord.courierVehiclePlate ?? ''})`] : []),
        `Status: ${orderStatusLabel}`,
      ],
      timeIso: ord.workerReceivedAtIso || ord.qrScannedAtIso || ord.approvedAtIso || ord.createdAtIso,
      target: isMarketContactApproved
        ? { tab: 'market_chat', orderId: ord.id }
        : isMarketContactRequest
          ? { tab: 'menu', subView: 'market_requests' }
          : orderTargetRole === 'market'
            ? { tab: 'menu', subView: 'markets' }
            : { tab: 'menu', subView: 'worker_materials' },
      ctaLabel: isMarketContactApproved
        ? 'Marketlə chat'
        : isMarketContactRequest
          ? 'Sorğuya Bax'
          : orderTargetRole === 'market'
            ? 'Market Sifarişinə Bax'
            : 'Sifarişimə Bax',
      marketChatOrderId: isMarketContactApproved ? ord.id : undefined,
      marketAcceptOrderId: isMarketContactRequest ? ord.id : undefined,
      marketAcceptWorkerName: isMarketContactRequest ? ord.workerName : undefined,
    });

    // Emit Market notification when Worker explicitly chooses "Kuryerlə göndər" or "Özüm götürəcəm"
    if (ord.status === 'employer_approved' && ord.deliveryMethodSelectedByWorker) {
      const wantsCourier = ord.deliveryMethod === 'delivery';
      list.push({
        id: `notif-mkt-delivery-choice-${ord.id}-${ord.deliveryMethod}`,
        category: wantsCourier ? 'courier' : 'market',
        targetRole: 'market',
        title: wantsCourier
          ? `Kuryer tələb olunur · ${ord.workerName} (#${ord.jobNumber})`
          : `Usta özü götürəcək · ${ord.workerName} (#${ord.jobNumber})`,
        summary: wantsCourier
          ? `${ord.workerName} malı kuryerlə göndərməyi seçdi — bu sifariş üçün kuryer çağırın.`
          : `${ord.workerName} "Özüm götürəcəm" seçimini etdi — kuryer çağırmağa ehtiyac yoxdur.`,
        details: [
          `Mağaza: ${ord.storeName}`,
          `Usta: ${ord.workerName}`,
          `Çatdırılma növü: ${deliveryLabel}`,
          ...(ord.jobAddress ? [`İş ünvanı: ${ord.jobAddress}`] : []),
          ...(ord.itemsList && ord.itemsList.length > 0
            ? [`Mallar: ${ord.itemsList.join(', ')}`]
            : [`Mallar: ${ord.itemsSummary}`]),
        ],
        timeIso: ord.deliveryMethodUpdatedAtIso || ord.updatedAtIso || ord.createdAtIso,
        target: { tab: 'operations' },
        ctaLabel: wantsCourier ? 'Əməliyyatlarda Kuryer Çağır' : 'Əməliyyatlarda Bax',
        marketOrderId: ord.id,
      });
    }

    if (
      ord.status === 'employer_approved' ||
      ord.status === 'dispatched' ||
      ord.status === 'courier_delivered'
    ) {
      list.push({
        id: `notif-mkt-accepted-${ord.id}`,
        category: 'market',
        targetRole: 'market',
        title:
          ord.status === 'employer_approved'
            ? `Qəbul edilən əlaqə · ${ord.workerName} (#${ord.jobNumber})`
            : ord.status === 'dispatched'
              ? `Kuryerlə göndərildi · ${ord.workerName} (#${ord.jobNumber})`
              : `Kuryer təhvil verdi · ${ord.workerName} (#${ord.jobNumber})`,
        summary:
          ord.status === 'employer_approved'
            ? `${ord.workerName} ilə əlaqə təsdiqləndi. Bu sifariş üçün kuryer çağırıb idarə edə bilərsiniz.`
            : `${ord.storeName} → ${ord.workerName} (${ord.courierName || 'Kuryer'})`,
        details: [
          `Mağaza: ${ord.storeName}`,
          `Usta: ${ord.workerName}`,
          `Çatdırılma növü: ${deliveryLabel}`,
          ...(ord.jobAddress ? [`İş ünvanı: ${ord.jobAddress}`] : []),
          ...(ord.itemsList && ord.itemsList.length > 0
            ? [`Mallar: ${ord.itemsList.join(', ')}`]
            : [`Mallar: ${ord.itemsSummary}`]),
          `Status: ${orderStatusLabel}`,
        ],
        timeIso:
          ord.courierDeliveredAtIso || ord.qrScannedAtIso || ord.approvedAtIso || ord.createdAtIso,
        target: { tab: 'operations' },
        ctaLabel: 'Əməliyyatlarda Bax',
        marketOrderId: ord.id,
      });
    }

    if (ord.status === 'dispatched' && ord.deliveryMethod !== 'pickup') {
      list.push({
        id: `notif-ord-${ord.id}-dispatched-courier`,
        category: 'courier',
        targetRole: 'delivery',
        title: `Çatdırılma Tapşırığı · #${ord.jobNumber}`,
        summary: `${ord.storeName} → ${ord.workerName} (${ord.jobAddress || 'Ünvan xəritədə'})`,
        details: [
          `Mağaza: ${ord.storeName}`,
          `Usta: ${ord.workerName}`,
          `Mallar: ${ord.itemsSummary}`,
          ...(ord.courierName ? [`Kuryer: ${ord.courierName}`] : []),
          `Status: ${orderStatusLabel}`,
        ],
        timeIso: ord.qrScannedAtIso || ord.createdAtIso,
        target: { tab: 'map' },
        ctaLabel: 'Xəritədə İzlə',
      });
    }
  }

  const courierVisibleCalloutIds = new Set(
    filterVisibleCalloutsForCourier(params.callouts, params.marketOrders).map((c) => c.id)
  );

  for (const c of params.callouts) {
    const callStatusLabel =
      c.status === 'arrived'
        ? `${c.courierName} mağazaya çatdı`
        : c.status === 'en_route'
          ? `${c.courierName} mağazaya yoldadır`
          : c.status === 'accepted_viewing'
            ? `${c.courierName} çağırışı qəbul etdi`
            : `${c.storeName} kuryeri çağırır`;

    const callTargetRole: PortalId = c.status === 'calling' ? 'delivery' : 'market';

    if (callTargetRole === 'delivery' && !courierVisibleCalloutIds.has(c.id)) {
      continue;
    }

    list.push({
      id: `notif-call-${c.id}-${c.status}`,
      category: 'courier',
      targetRole: callTargetRole,
      title: `Kuryer Çağırışı · ${c.storeName}`,
      summary: callStatusLabel,
      details: [
        `Mağaza: ${c.storeName}`,
        `Ünvan: ${c.storeAddress}`,
        `Kuryer: ${c.courierName} (${c.courierPlate})`,
        `Status: ${callStatusLabel}`,
      ],
      timeIso: c.arrivedAtIso || c.departedAtIso || c.acceptedAtIso || c.createdAtIso,
      target: c.status === 'arrived' ? { tab: 'menu', subView: 'hub' } : { tab: 'map' },
      ctaLabel: c.status === 'arrived' ? 'Menyuda Aç' : 'Xəritədə Gör',
    });

    if (c.handoverStage === 'handed_over') {
      list.push({
        id: `notif-call-handover-${c.id}`,
        category: 'courier',
        targetRole: 'delivery',
        title: `QR Təhvil Təsdiqləndi · ${c.storeName}`,
        summary: `${c.storeName} malı QR (${c.courierQrCode || ''}) ilə sizə təhvil verdi.`,
        details: [
          `Mağaza: ${c.storeName}`,
          `Kuryer: ${c.courierName} (${c.courierPlate})`,
          'Status: Mal kuryerə təhvil verildi',
        ],
        timeIso: c.handedOverAtIso || c.createdAtIso,
        target: { tab: 'menu', subView: 'history' },
        ctaLabel: 'Tarixçədə Bax',
      });
    }
  }

  const demoTxPattern = /\b(demo|test|seed|mock|başlanğıc)\b/i;
  for (const tx of params.wallet.transactions.slice(0, 8)) {
    if (!tx || demoTxPattern.test(tx.id) || demoTxPattern.test(tx.title)) continue;
    const txTargetRole: PortalId =
      tx.type === 'escrow_lock'
        ? 'employer'
        : tx.type === 'market_split'
          ? 'market'
          : 'worker';

    list.push({
      id: `notif-tx-${tx.id}`,
      category: 'wallet',
      targetRole: txTargetRole,
      targetUserId: params.userUid,
      title: `Balans Əməliyyatı · ${tx.amount >= 0 ? '+' : ''}${tx.amount} ₼`,
      summary: tx.title,
      details: [
        `Məbləğ: ${tx.amount >= 0 ? '+' : ''}${tx.amount} ₼`,
        `Ödəniş üsulu: ${tx.method.toUpperCase()}`,
        `Əməliyyat: ${tx.title}`,
      ],
      timeIso: tx.createdAtIso,
      target: { tab: 'profile', subView: 'account_details' },
      ctaLabel: 'Balansa Keç',
    });
  }

  const scoped = params.activePortal
    ? list.filter(
        (item) =>
          item.targetRole === params.activePortal &&
          (!item.targetUserId || !params.userUid || item.targetUserId === params.userUid)
      )
    : list;

  return scoped.sort((a, b) => b.timeIso.localeCompare(a.timeIso));
}
