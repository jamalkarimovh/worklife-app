import { describe, expect, it } from 'vitest';
import { readAuditEvents } from '../../core/security.ts';
import { buildWorkLifeNotifications } from '../../modules/notifications/NotificationsModule.tsx';
import {
  MARKET_STORES,
  advanceMaterialOrderStatus,
  approveWorkerForJob,
  completeJobWithPin,
  completeMaterialDelivery,
  confirmMaterialReceivedByWorker,
  createCourierCallout,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadWallet,
  markCourierArrived,
  openCourierCalloutDetails,
  rateCompletedJobWorker,
  reserveJobByWorker,
  startCourierEnRoute,
  toggleJobShowMarkets,
} from '../../services/worklifeStore.ts';

describe('WorkLife end-to-end 4-actor business flow', () => {
  it('completes Employer -> Worker -> Market -> Courier -> Escrow PIN -> Rating & Audit trail', () => {
    // 1. Employer creates job with card escrow
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Şit yenilənməsi',
      exactAddressNote: 'Nərimanov r., Təbriz 42',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 120,
      paymentMethod: 'card',
      urgent: true,
      employerId: 'emp_e2e',
      employerName: 'Kamran',
    });
    expect(loadWallet().escrowLocked).toBe(120);

    // 2. Worker reserves & Employer approves + enables markets
    reserveJobByWorker(job.id, {
      workerId: 'wrk_e2e',
      workerName: 'Elvin Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 30,
      verified: true,
      etaMinutes: 14,
      maskedProxy: 'WL-WRK-E2E',
    });
    approveWorkerForJob(job.id, 'wrk_e2e', 'emp_e2e');
    toggleJobShowMarkets(job.id, 'emp_e2e', true);

    // 3. Worker creates material order to VoltPro
    const store = MARKET_STORES[0];
    const orders = createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Elvin Usta',
      workerProfession: 'electrician',
      employerName: 'Kamran',
      jobAddress: job.exactAddressNote,
      jobCoords: job.exactCoords,
      itemsSummary: 'Schneider 25A x2',
      totalAmount: 28,
      deliveryMethod: 'delivery',
      paymentMethod: 'wallet',
      actorUid: 'wrk_e2e',
    });
    const orderId = orders[0].id;

    // 4. Market approves, calls courier, courier accepts -> en_route -> arrived, QR dispatch
    advanceMaterialOrderStatus(orderId, 'employer_approved', 'market', 'Təsdiq');
    expect(loadWallet().marketPayable).toBe(28);

    const callouts = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });
    const callId = callouts[0].id;
    openCourierCalloutDetails(callId);
    startCourierEnRoute(callId);
    markCourierArrived(callId);

    dispatchMaterialOrderToCourier(orderId, 'Rəşad Kuryer', 'WL-KURYER-2026');
    completeMaterialDelivery(orderId);
    confirmMaterialReceivedByWorker(orderId, 'wrk_e2e');

    // 5. Worker completes job with handover PIN & Employer rates 5 stars
    const done = completeJobWithPin(job.id, job.handoverPin, 'wrk_e2e');
    expect(done.ok).toBe(true);
    expect(loadWallet().escrowLocked).toBe(0);
    expect(loadWallet().workerNetBalance).toBe(108); // 120 - 10% (12)

    rateCompletedJobWorker(job.id, 'emp_e2e', 5, 'Mükəmməl xidmət', 'wrk_e2e');

    // 6. Verify Notifications and Audit trail reflect entire flow
    const notifs = buildWorkLifeNotifications({
      jobs: loadJobs(),
      marketOrders: loadMarketOrders(),
      callouts: loadCourierCallouts(),
      wallet: loadWallet(),
    });
    expect(notifs.some((n) => n.category === 'job')).toBe(true);
    expect(notifs.some((n) => n.category === 'market')).toBe(true);
    expect(notifs.some((n) => n.category === 'courier')).toBe(true);
    expect(notifs.some((n) => n.category === 'wallet')).toBe(true);

    const auditActions = readAuditEvents().map((a) => a.action);
    expect(auditActions).toContain('JOB_CREATED');
    expect(auditActions).toContain('WORKER_APPROVED_MAP_REMOVED');
    expect(auditActions).toContain('MATERIAL_QR_DISPATCHED');
    expect(auditActions).toContain('MATERIAL_RECEIVED');
    expect(auditActions).toContain('JOB_COMPLETED_PIN_VERIFIED');
    expect(auditActions).toContain('JOB_RATED');
  });
});
