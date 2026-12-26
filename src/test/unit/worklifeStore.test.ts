import { describe, expect, it } from 'vitest';
import {
  MARKET_STORES,
  addCustomMarketProduct,
  addUserSuggestion,
  advanceMaterialOrderStatus,
  appendSupportMessage,
  approveWorkerForJob,
  cancelCourierCallout,
  cancelJobListing,
  completeJobWithPin,
  confirmMaterialReceivedByWorker,
  createCourierCallout,
  createJobListing,
  createMarketPromotion,
  createMaterialOrder,
  deleteCustomMarketProduct,
  deleteMarketPromotion,
  dispatchMaterialOrderToCourier,
  getTodayCourierAcceptedCount,
  getTodayMarketAcceptedCount,
  loadCustomMarketProducts,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  loadSupportMessages,
  loadUserSuggestions,
  loadWallet,
  markCourierArrived,
  markJobCancelled,
  openCourierCalloutDetails,
  paySubscriptionUpgrade,
  rateCompletedJobWorker,
  rejectMaterialOrder,
  rejectWorkerReservation,
  reopenJobToMap,
  reserveJobByWorker,
  revertCourierCalloutStep,
  sendMaterialOrderMessage,
  startCourierEnRoute,
  toggleJobShowMarkets,
  toggleMarketPromotion,
  topUpWalletByIdCode,
  updateCustomMarketProduct,
  withdrawWalletToCard,
} from '../../services/worklifeStore.ts';

describe('worklifeStore domain logic', () => {
  it('handles full job lifecycle (create -> reserve -> approve -> toggle markets -> PIN complete -> rate)', () => {
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Avtomat şitinin dəyişilməsi',
      exactAddressNote: 'Təbriz küç. 42',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 100,
      paymentMethod: 'card',
      urgent: true,
      employerId: 'emp_1',
      employerName: 'Kamran',
    });

    expect(job.status).toBe('open');
    expect(loadWallet().escrowLocked).toBe(100);

    reserveJobByWorker(job.id, {
      workerId: 'wrk_1',
      workerName: 'Rəşad Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 40,
      verified: true,
      etaMinutes: 12,
      maskedProxy: 'WL-WRK-1',
    });

    approveWorkerForJob(job.id, 'wrk_1', 'emp_1');
    let current = loadJobs().find((j) => j.id === job.id)!;
    expect(current.status).toBe('assigned');
    expect(current.selectedWorkerId).toBe('wrk_1');

    toggleJobShowMarkets(job.id, 'emp_1', false);
    current = loadJobs().find((j) => j.id === job.id)!;
    expect(current.showMarketsToWorker).toBe(false);

    // Wrong PIN fails
    expect(completeJobWithPin(job.id, '0000', 'wrk_1').ok).toBe(false);

    // Valid PIN completes & releases escrow minus 10% commission
    const done = completeJobWithPin(job.id, job.handoverPin, 'wrk_1');
    expect(done.ok).toBe(true);
    expect(loadWallet().escrowLocked).toBe(0);
    expect(loadWallet().workerNetBalance).toBe(90);

    rateCompletedJobWorker(job.id, 'emp_1', 5, 'Əla iş!', 'wrk_1');
    current = loadJobs().find((j) => j.id === job.id)!;
    expect(current.workerRatingGiven).toBe(5);
    expect(current.workerRatings?.wrk_1?.stars).toBe(5);
  });

  it('handles crew jobs, rejection, reopen, cash commission, and cancellation', () => {
    const crewJob = createJobListing({
      professionId: 'handyman',
      title: 'Briqada işi',
      exactAddressNote: 'Xətai r.',
      exactCoords: { lat: 40.38, lng: 49.88 },
      price: 50,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_2',
      employerName: 'Nigar',
      isCrewJob: true,
      requiredWorkers: 2,
    });

    reserveJobByWorker(crewJob.id, {
      workerId: 'w1',
      workerName: 'Usta 1',
      professionId: 'handyman',
      rating: 4.8,
      completedJobs: 10,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-1',
    });
    reserveJobByWorker(crewJob.id, {
      workerId: 'w2',
      workerName: 'Usta 2',
      professionId: 'handyman',
      rating: 4.9,
      completedJobs: 15,
      verified: true,
      etaMinutes: 12,
      maskedProxy: 'WL-2',
    });

    // First approval keeps crew job open (1/2)
    approveWorkerForJob(crewJob.id, 'w1', 'emp_2');
    expect(loadJobs().find((j) => j.id === crewJob.id)?.status).toBe('open');

    // Second approval closes crew job (2/2)
    approveWorkerForJob(crewJob.id, 'w2', 'emp_2');
    expect(loadJobs().find((j) => j.id === crewJob.id)?.status).toBe('assigned');

    reopenJobToMap(crewJob.id, 'emp_2');
    expect(loadJobs().find((j) => j.id === crewJob.id)?.status).toBe('open');

    reserveJobByWorker(crewJob.id, {
      workerId: 'w3',
      workerName: 'Usta 3',
      professionId: 'handyman',
      rating: 4.5,
      completedJobs: 5,
      verified: false,
      etaMinutes: 20,
      maskedProxy: 'WL-3',
    });
    rejectWorkerReservation(crewJob.id, 'w3', 'emp_2');
    expect(loadJobs().find((j) => j.id === crewJob.id)?.reservations).toHaveLength(0);

    // Cash PIN completion deducts 10% (5 AZN)
    const done = completeJobWithPin(crewJob.id, crewJob.handoverPin, 'w1');
    expect(done.ok).toBe(true);
    expect(loadWallet().workerNetBalance).toBe(-5);

    // Item #24: Completed jobs are protected and cannot be cancelled or deleted
    markJobCancelled(crewJob.id, 'emp_2');
    expect(loadJobs().find((j) => j.id === crewJob.id)?.status).toBe('completed');
    cancelJobListing(crewJob.id, 'emp_2');
    expect(loadJobs().find((j) => j.id === crewJob.id)?.status).toBe('completed');

    // Open jobs can still be cancelled normally
    const openCancelJob = createJobListing({
      professionId: 'handyman',
      title: 'Ləğv ediləcək açıq iş',
      exactAddressNote: 'Yasamal',
      exactCoords: { lat: 40.39, lng: 49.81 },
      price: 40,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_2',
      employerName: 'Vüqar',
    });
    markJobCancelled(openCancelJob.id, 'emp_2');
    expect(loadJobs().find((j) => j.id === openCancelJob.id)).toBeUndefined();
    cancelJobListing(openCancelJob.id, 'emp_2');
    expect(loadJobs().find((j) => j.id === openCancelJob.id)).toBeUndefined();
  });

  it('handles market orders, real courier metadata dispatch, rejection, promos & custom products', () => {
    const store = MARKET_STORES[0];
    const orders = createMaterialOrder({
      jobId: 'job_x',
      jobNumber: 500,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Usta Elvin',
      employerName: 'Kamran',
      itemsSummary: 'Schneider 25A',
      totalAmount: 30,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_1',
    });
    const orderId = orders[0].id;

    advanceMaterialOrderStatus(orderId, 'employer_approved', 'market', 'Təsdiq');
    expect(loadWallet().marketPayable).toBe(30);

    // Item #2: Dispatch uses real passed courier metadata without demo hardcoded plates
    const disp = dispatchMaterialOrderToCourier(orderId, 'Elvin Kuryer', 'WL-CUSTOM-QR');
    expect(disp.ok).toBe(true);
    const dispatched = loadMarketOrders().find((o) => o.id === orderId)!;
    expect(dispatched.courierName).toBe('Elvin Kuryer');
    expect(typeof dispatched.courierVehiclePlate).toBe('string');
    expect(dispatched.courierQrCode).toBe('WL-CUSTOM-QR');

    sendMaterialOrderMessage(orderId, 'market', 'Yola çıxdı');
    confirmMaterialReceivedByWorker(orderId, 'wrk_1');
    expect(loadMarketOrders().find((o) => o.id === orderId)?.status).toBe('delivered');
    expect(getTodayMarketAcceptedCount(loadMarketOrders(), store.id)).toBe(1);

    // Reject second order
    const orders2 = createMaterialOrder({
      jobId: 'job_y',
      jobNumber: 501,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Usta B',
      employerName: 'Nigar',
      itemsSummary: 'Kabel',
      totalAmount: 20,
      actorUid: 'wrk_2',
    });
    rejectMaterialOrder(orders2[0].id, 'market', 'Stokda yoxdur');
    expect(loadMarketOrders().find((o) => o.id === orders2[0].id)?.status).toBe('rejected');

    // Promos & Custom products CRUD
    const promos = createMarketPromotion({
      storeId: store.id,
      storeName: store.name,
      title: 'Test Promo',
      badgeText: '-10%',
      description: 'Desc',
      coords: store.coords,
      address: store.address,
    });
    const promoId = promos[0].id;
    toggleMarketPromotion(promoId);
    expect(loadMarketPromotions().find((p) => p.id === promoId)?.active).toBe(false);
    deleteMarketPromotion(promoId);
    expect(loadMarketPromotions().find((p) => p.id === promoId)).toBeUndefined();

    const prods = addCustomMarketProduct({
      storeId: store.id,
      nameAz: 'Yeni Rozetka',
      price: 12,
      category: 'electrician',
    });
    const prodId = prods[0].id;
    updateCustomMarketProduct(prodId, { price: 15 });
    expect(loadCustomMarketProducts().find((p) => p.id === prodId)?.price).toBe(15);
    deleteCustomMarketProduct(prodId);
    expect(loadCustomMarketProducts()).toHaveLength(0);
  });

  it('enforces courier callout workflow and single-active-order lock', () => {
    const store = MARKET_STORES[0];
    const c1List = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });
    const c2List = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });
    const c1Id = c1List[0].id;
    const c2Id = c2List[0].id;

    // Accept c1
    const afterAccept = openCourierCalloutDetails(c1Id);
    expect(afterAccept.find((c) => c.id === c1Id)?.status).toBe('accepted_viewing');

    // Accepting c2 while c1 active must be blocked
    const blocked = openCourierCalloutDetails(c2Id);
    expect(blocked.find((c) => c.id === c2Id)?.status).toBe('calling');

    // Revert c1 -> en_route -> arrived
    revertCourierCalloutStep(c1Id);
    openCourierCalloutDetails(c1Id);
    startCourierEnRoute(c1Id);
    markCourierArrived(c1Id);
    expect(getTodayCourierAcceptedCount([
      ...afterAccept.filter((c) => c.id === c1Id),
    ], [])).toBeGreaterThanOrEqual(1);

    cancelCourierCallout(c2Id);
  });

  it('validates wallet top-up, Luhn withdrawal, cash rejection, and persistent support store', () => {
    expect(
      topUpWalletByIdCode({ idCode: '48291735', amount: 100, method: 'cash' }).ok
    ).toBe(false);

    const topup = topUpWalletByIdCode({ idCode: '48291735', amount: 100, method: 'm10' });
    expect(topup.ok).toBe(true);
    expect(topup.wallet.workerNetBalance).toBe(100);

    // Invalid Luhn card rejected
    expect(
      withdrawWalletToCard({ cardNumber: '4111111111111112', amount: 20 }).ok
    ).toBe(false);

    // Valid Luhn card succeeds
    const wd = withdrawWalletToCard({ cardNumber: '4111111111111111', amount: 30 });
    expect(wd.ok).toBe(true);
    expect(wd.wallet.workerNetBalance).toBe(70);

    // Subscription upgrade via wallet
    const sub = paySubscriptionUpgrade({
      tier: 'pro',
      amount: 19,
      method: 'wallet',
      idCode: '48291735',
    });
    expect(sub.ok).toBe(true);
    expect(sub.wallet.workerNetBalance).toBe(51);

    // Persistent support chat & suggestions
    appendSupportMessage('user', 'Salam test');
    expect(loadSupportMessages().some((m) => m.text === 'Salam test')).toBe(true);
    addUserSuggestion('system', 'Daha sürətli xəritə');
    expect(loadUserSuggestions()).toHaveLength(1);
  });
});
