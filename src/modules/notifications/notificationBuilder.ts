import type { PortalId } from '../../core/countryConfig.ts';
import type { MainTab } from '../../components/layout/BottomNav.tsx';
import {
  formatJobPrice,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
  type WalletState,
} from '../../services/worklifeStore.ts';
import type { AccountSubView, MenuSubView } from '../menu/MenuProfileModules.tsx';

export type NotificationTarget =
  | { tab: Extract<MainTab, 'map'> }
  | { tab: Extract<MainTab, 'menu'>; subView: MenuSubView }
  | { tab: Extract<MainTab, 'profile'>; subView: AccountSubView };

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
          'İşsahibi panelindən ustaya ulduz verə bilərsiniz.',
        ],
        timeIso: job.completedAtIso || job.createdAtIso,
        target: { tab: 'map' },
        ctaLabel: 'Dəyərləndir',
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
        target: { tab: 'map' },
        ctaLabel: 'Marketdə Gör',
      });
    }

    const orderTargetRole: PortalId =
      ord.status === 'requested' ? 'market' : 'worker';

    list.push({
      id: `notif-ord-${ord.id}-${ord.status}`,
      category: 'market',
      targetRole: orderTargetRole,
      title: `Market Sifarişi #${ord.jobNumber} · ${ord.storeName}`,
      summary: `${ord.itemsSummary} (${ord.totalAmount} ₼)`,
      details: [
        `Mağaza: ${ord.storeName}`,
        `Usta: ${ord.workerName}`,
        `Çatdırılma növü: ${deliveryLabel}`,
        ...(ord.jobAddress ? [`İş ünvanı: ${ord.jobAddress}`] : []),
        ...(ord.courierName ? [`Kuryer: ${ord.courierName} (${ord.courierVehiclePlate ?? ''})`] : []),
        ...(ord.rejectionReason ? [`Səbəb: ${ord.rejectionReason}`] : []),
        `Status: ${orderStatusLabel}`,
      ],
      timeIso: ord.workerReceivedAtIso || ord.qrScannedAtIso || ord.createdAtIso,
      target:
        orderTargetRole === 'market'
          ? { tab: 'menu', subView: 'markets' }
          : { tab: 'menu', subView: 'worker_materials' },
      ctaLabel: orderTargetRole === 'market' ? 'Market Sifarişinə Bax' : 'Sifarişimə Bax',
    });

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
        target: { tab: 'menu', subView: 'hub' },
        ctaLabel: 'Menyuda Bax',
      });
    }
  }

  for (const tx of params.wallet.transactions.slice(0, 8)) {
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

  if (scoped.length === 0) {
    scoped.push({
      id: `notif-welcome-worklife-${params.activePortal ?? 'all'}`,
      category: params.activePortal === 'delivery' ? 'courier' : params.activePortal === 'market' ? 'market' : 'job',
      targetRole: params.activePortal ?? 'employer',
      title: 'WorkLife Hazırdır',
      summary: 'Yalnız sizin rolunuza və hesabınıza aid şəxsi bildirişlər burada görünəcək.',
      details: [
        'İşsahibi kimi yeni elan yaradıb ustanı seçə bilərsiniz.',
        'Usta kimi ərazidəki elanları rezerv edib ünvana gedə bilərsiniz.',
        'Market və Kuryer bölmələrindən canlı sifariş və təhvil axınını idarə edə bilərsiniz.',
      ],
      timeIso: '2026-12-01T00:00:00.000Z',
      target: { tab: 'map' },
      ctaLabel: 'Xəritəyə Keç',
    });
  }

  return scoped.sort((a, b) => b.timeIso.localeCompare(a.timeIso));
}
