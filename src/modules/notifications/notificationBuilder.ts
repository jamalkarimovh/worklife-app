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

      list.push({
        id: `notif-res-${job.id}-${res.workerId}-${res.status}`,
        category: 'job',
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

    list.push({
      id: `notif-ord-${ord.id}-${ord.status}`,
      category: 'market',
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
      target: { tab: 'menu', subView: 'markets' },
      ctaLabel: 'Market Sifarişinə Bax',
    });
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

    list.push({
      id: `notif-call-${c.id}-${c.status}`,
      category: 'courier',
      title: `Kuryer Çağırışı · ${c.storeName}`,
      summary: callStatusLabel,
      details: [
        `Mağaza: ${c.storeName}`,
        `Ünvan: ${c.storeAddress}`,
        `Kuryer: ${c.courierName} (${c.courierPlate})`,
        `Status: ${callStatusLabel}`,
      ],
      timeIso: c.departedAtIso || c.acceptedAtIso || c.createdAtIso,
      target: { tab: 'map' },
      ctaLabel: 'Xəritədə Gör',
    });
  }

  for (const tx of params.wallet.transactions.slice(0, 8)) {
    list.push({
      id: `notif-tx-${tx.id}`,
      category: 'wallet',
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

  if (list.length === 0) {
    list.push({
      id: 'notif-welcome-worklife',
      category: 'job',
      title: 'WorkLife Hazırdır',
      summary: 'Yeni iş elanları, usta müraciətləri, market sifarişləri və balans əməliyyatları burada görünəcək.',
      details: [
        'İşsahibi kimi yeni elan yaradıb ustanı seçə bilərsiniz.',
        'Usta kimi ərazidəki elanları rezerv edib Bolt/Uber və ya marşrutla gedə bilərsiniz.',
        'Market və Çatdırılma bölmələrindən canlı sifariş və kuryer axınını idarə edə bilərsiniz.',
      ],
      timeIso: '2026-12-01T00:00:00.000Z',
      target: { tab: 'map' },
      ctaLabel: 'Xəritəyə Keç',
    });
  }

  return list.sort((a, b) => b.timeIso.localeCompare(a.timeIso));
}
