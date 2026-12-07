import { emitTelemetryEvent } from '../../core/aiControlBus.ts';
import { getActiveCountry, type Coordinates, type PaymentMethodId } from '../../core/countryConfig.ts';
import { getActivePolicy, isEntitySuspended } from '../../core/policyEngine.ts';
import {
  generateApproximateCoords,
  generateFourDigitPin,
  recordAuditEvent,
  sanitizeText,
} from '../../core/security.ts';
import { playSoundForCategory } from '../../core/soundAndVibration.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { JOBS_KEY, notifyStateChange } from './eventBus.ts';
import type { JobListing, ProfessionId, WorkerReservation } from './types.ts';
import { adjustWallet } from './walletStore.ts';

const PERSISTENT_INPROGRESS_JOBS_KEY = 'worklife_persistent_inprogress_jobs_v1';

export function formatJobPrice(
  job: Pick<JobListing, 'price' | 'currencySymbol' | 'priceNegotiable'>,
  negotiableLabel = 'Razılaşma yolu ilə'
): string {
  if (job.priceNegotiable) return negotiableLabel;
  return `${job.price} ${job.currencySymbol}`;
}

export function loadJobs(): JobListing[] {
  const parsed = storageGet<unknown>(JOBS_KEY, []);
  const primary = Array.isArray(parsed) ? (parsed as JobListing[]) : [];
  const backupRaw = storageGet<unknown>(PERSISTENT_INPROGRESS_JOBS_KEY, []);
  const backup = Array.isArray(backupRaw) ? (backupRaw as JobListing[]) : [];

  if (backup.length === 0) return primary;

  const existingIds = new Set(primary.map((j) => j.id));
  const restored = backup.filter((b) => b.status === 'assigned' && !existingIds.has(b.id));
  if (restored.length === 0) return primary;

  const merged = [...restored, ...primary];
  storageSet(JOBS_KEY, merged);
  return merged;
}

export function saveJobs(jobs: JobListing[]): void {
  storageSet(JOBS_KEY, jobs);
  storageSet(
    PERSISTENT_INPROGRESS_JOBS_KEY,
    jobs.filter((j) => j.status === 'assigned')
  );
  notifyStateChange();
}

export function createJobListing(params: {
  professionId: ProfessionId;
  title: string;
  exactAddressNote: string;
  exactCoords: Coordinates;
  price: number;
  priceNegotiable?: boolean;
  paymentMethod: PaymentMethodId;
  paymentMethods?: PaymentMethodId[];
  urgent: boolean;
  photoDataUrl?: string;
  employerId: string;
  employerName: string;
  tenantId?: string;
  isCrewJob?: boolean;
  requiredWorkers?: number;
  countryCode?: string;
}): JobListing {
  if (isEntitySuspended(params.employerId) || isEntitySuspended(params.tenantId)) {
    emitTelemetryEvent({
      category: 'security',
      eventType: 'SUSPENDED_ENTITY_ATTEMPT',
      actorUid: params.employerId,
      targetId: params.tenantId ?? params.employerId,
      tenantId: params.tenantId,
    });
    throw new Error('Bu hesab BigEye tərəfindən müvəqqəti məhdudlaşdırılıb.');
  }

  const policy = getActivePolicy();
  const jobs = loadJobs();
  const nextNumber = jobs.reduce((m, j) => Math.max(m, j.jobNumber), 105) + 1;

  // Guarantee a unique 4-digit handover PIN across all active/open jobs
  const usedActivePins = new Set(
    jobs.filter((j) => j.status === 'open' || j.status === 'assigned').map((j) => j.handoverPin)
  );
  let uniquePin = generateFourDigitPin();
  for (let attempt = 0; attempt < 25 && usedActivePins.has(uniquePin); attempt += 1) {
    uniquePin = generateFourDigitPin(nextNumber + attempt + 17);
  }
  const country = getActiveCountry(params.countryCode ?? 'AZ');
  const methods =
    params.paymentMethods && params.paymentMethods.length > 0
      ? params.paymentMethods
      : [params.paymentMethod];

  const isNegotiable = Boolean(params.priceNegotiable);
  const boundedPrice = isNegotiable
    ? 0
    : Math.min(policy.maxSingleJobPriceAzn, Math.max(10, Math.round(params.price)));

  const created: JobListing = {
    id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    jobNumber: nextNumber,
    tenantId: params.tenantId,
    professionId: params.professionId,
    title: sanitizeText(params.title, 200),
    exactAddressNote: sanitizeText(params.exactAddressNote, 180),
    exactCoords: params.exactCoords,
    approxCoords: generateApproximateCoords(params.exactCoords, nextNumber),
    price: boundedPrice,
    priceNegotiable: isNegotiable,
    currencySymbol: country.currencySymbol,
    paymentMethod: methods[0],
    paymentMethods: methods,
    urgent: params.urgent,
    status: 'open',
    employerId: params.employerId,
    employerName: sanitizeText(params.employerName, 80),
    employerMaskedProxy: `WL-CL-${nextNumber}`,
    isCrewJob: Boolean(params.isCrewJob),
    requiredWorkers: params.isCrewJob ? Math.max(2, Math.min(20, params.requiredWorkers ?? 5)) : 1,
    approvedWorkerIds: [],
    selectedWorkerId: null,
    showMarketsToWorker: true,
    handoverPin: uniquePin,
    photoDataUrl: params.photoDataUrl,
    reservations: [],
    createdAtIso: new Date().toISOString(),
  };

  saveJobs([created, ...jobs]);

  if (created.price > 0 && created.paymentMethod !== 'cash') {
    adjustWallet({
      escrowDelta: created.price,
      workerDelta: 0,
      marketDelta: 0,
      tx: {
        title: `#${created.jobNumber} Escrow depozit bloku`,
        amount: created.price,
        method: created.paymentMethod,
        type: 'escrow_lock',
      },
    });
  }

  recordAuditEvent({
    actorUid: params.employerId,
    action: 'JOB_CREATED',
    targetId: created.id,
    tenantId: created.tenantId,
    entityType: 'job',
    summary: `Job #${created.jobNumber} (${created.professionId}) posted at ${created.price} ${country.currency}`,
  });

  emitTelemetryEvent({
    category: 'job_lifecycle',
    eventType: 'JOB_CREATED',
    actorUid: params.employerId,
    targetId: created.id,
    tenantId: created.tenantId,
    amountAzn: created.price,
  });

  return created;
}

export function reserveJobByWorker(
  jobId: string,
  worker: Omit<WorkerReservation, 'status' | 'reservedAtIso'>
): JobListing[] {
  const jobs = loadJobs().map((job) => {
    if (job.id !== jobId || job.status !== 'open') return job;
    const others = job.reservations.filter((r) => r.workerId !== worker.workerId);
    const reservation: WorkerReservation = {
      ...worker,
      status: 'pending',
      reservedAtIso: new Date().toISOString(),
    };
    return {
      ...job,
      reservations: [...others, reservation],
    };
  });

  saveJobs(jobs);
  recordAuditEvent({
    actorUid: worker.workerId,
    action: 'JOB_RESERVED',
    targetId: jobId,
    summary: `${worker.workerName} reserved ${jobId}`,
  });
  return jobs;
}

export function approveWorkerForJob(
  jobId: string,
  workerId: string,
  employerUid: string
): JobListing[] {
  const jobs = loadJobs().map((job) => {
    if (job.id !== jobId) return job;

    if (job.isCrewJob && (job.requiredWorkers ?? 1) > 1) {
      const targetCount = job.requiredWorkers ?? 5;
      const existingApproved = job.approvedWorkerIds ?? [];
      const nextApproved = existingApproved.includes(workerId)
        ? existingApproved
        : [...existingApproved, workerId];
      const isFull = nextApproved.length >= targetCount;

      return {
        ...job,
        status: isFull ? ('assigned' as const) : ('open' as const),
        selectedWorkerId: workerId,
        approvedWorkerIds: nextApproved,
        showMarketsToWorker: job.showMarketsToWorker ?? true,
        reservations: job.reservations.map((r) => ({
          ...r,
          status:
            r.workerId === workerId || nextApproved.includes(r.workerId)
              ? ('approved' as const)
              : isFull
                ? ('rejected' as const)
                : r.status,
        })),
      };
    }

    return {
      ...job,
      status: 'assigned' as const,
      selectedWorkerId: workerId,
      approvedWorkerIds: [workerId],
      showMarketsToWorker: job.showMarketsToWorker ?? true,
      reservations: job.reservations.map((r) => ({
        ...r,
        status: r.workerId === workerId ? ('approved' as const) : ('rejected' as const),
      })),
    };
  });

  saveJobs(jobs);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'WORKER_APPROVED_MAP_REMOVED',
    targetId: jobId,
    summary: `Worker ${workerId} approved; job ${jobId} assigned`,
  });
  return jobs;
}

export function toggleJobShowMarkets(
  jobId: string,
  employerUid: string,
  show: boolean
): JobListing[] {
  const jobs = loadJobs().map((job) => {
    if (job.id !== jobId) return job;
    return {
      ...job,
      showMarketsToWorker: show,
    };
  });
  saveJobs(jobs);
  recordAuditEvent({
    actorUid: employerUid,
    action: show ? 'JOB_MARKETS_ENABLED' : 'JOB_MARKETS_DISABLED',
    targetId: jobId,
    summary: `Employer ${show ? 'enabled' : 'disabled'} nearby markets for worker on job ${jobId}`,
  });
  return jobs;
}

export function rejectWorkerReservation(
  jobId: string,
  workerId: string,
  employerUid: string
): JobListing[] {
  const jobs = loadJobs().map((job) => {
    if (job.id !== jobId) return job;
    return {
      ...job,
      reservations: job.reservations.filter((r) => r.workerId !== workerId),
    };
  });
  saveJobs(jobs);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'WORKER_REJECTED',
    targetId: jobId,
    summary: `Worker ${workerId} reservation removed on ${jobId}`,
  });
  return jobs;
}

export function reopenJobToMap(jobId: string, employerUid: string): JobListing[] {
  const jobs = loadJobs().map((job) => {
    if (job.id !== jobId) return job;
    return {
      ...job,
      status: 'open' as const,
      selectedWorkerId: null,
      approvedWorkerIds: [],
      reservations: [],
    };
  });
  saveJobs(jobs);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'JOB_REOPENED',
    targetId: jobId,
    summary: `Job ${jobId} reopened onto public map`,
  });
  return jobs;
}

export function markJobCancelled(jobId: string, employerUid: string): JobListing[] {
  const jobs = loadJobs().map((job) =>
    job.id === jobId
      ? { ...job, status: 'cancelled' as const, cancelledAtIso: new Date().toISOString() }
      : job
  );
  saveJobs(jobs);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'JOB_CANCELLED',
    targetId: jobId,
    summary: `Job ${jobId} marked cancelled (5s worker notice)`,
  });
  return jobs;
}

export function cancelJobListing(jobId: string, employerUid: string): JobListing[] {
  const jobs = loadJobs().filter((job) => job.id !== jobId);
  saveJobs(jobs);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'JOB_CANCELLED',
    targetId: jobId,
    summary: `Job ${jobId} removed from system after cancellation`,
  });
  return jobs;
}

export function verifyJobHandoverPin(
  jobId: string,
  enteredPin: string,
  actorUid: string
): boolean {
  const current = loadJobs();
  const target = current.find((j) => j.id === jobId);
  if (!target || target.status === 'completed') return false;
  if (target.handoverPin !== enteredPin.trim()) {
    emitTelemetryEvent({
      category: 'security',
      eventType: 'PIN_VERIFICATION_FAILED',
      actorUid,
      targetId: jobId,
      tenantId: target.tenantId,
    });
    return false;
  }
  return true;
}

export function workerWithdrawFromJob(
  jobId: string,
  workerId: string,
  workerName: string
): JobListing[] {
  const nowIso = new Date().toISOString();
  const jobs = loadJobs().map((job) => {
    if (job.id !== jobId) return job;
    const remainingApproved = (job.approvedWorkerIds ?? []).filter((id) => id !== workerId);
    const nextSelected = remainingApproved[0] ?? null;
    const stillAssigned = Boolean(job.isCrewJob && remainingApproved.length >= (job.requiredWorkers ?? 1));
    return {
      ...job,
      status: stillAssigned ? ('assigned' as const) : ('open' as const),
      selectedWorkerId: nextSelected,
      approvedWorkerIds: remainingApproved,
      lastWithdrawnWorkerName: sanitizeText(workerName, 80),
      withdrawnAtIso: nowIso,
      reservations: job.reservations.map((r) =>
        r.workerId === workerId ? { ...r, status: 'rejected' as const } : r
      ),
    };
  });

  saveJobs(jobs);
  recordAuditEvent({
    actorUid: workerId,
    action: 'WORKER_WITHDREW_JOB',
    targetId: jobId,
    summary: `Worker ${sanitizeText(workerName, 80)} withdrew from job ${jobId}`,
  });
  return jobs;
}

export function completeJobWithPin(
  jobId: string,
  enteredPin: string,
  actorUid: string
): { ok: boolean; jobs: JobListing[] } {
  const current = loadJobs();
  const target = current.find((j) => j.id === jobId);
  if (!target || target.status === 'completed' || target.handoverPin !== enteredPin.trim()) {
    if (target && target.status !== 'completed') {
      emitTelemetryEvent({
        category: 'security',
        eventType: 'PIN_VERIFICATION_FAILED',
        actorUid,
        targetId: jobId,
        tenantId: target.tenantId,
      });
    }
    return { ok: false, jobs: current };
  }

  const commissionRate = getActivePolicy().commissionRatePercent;
  const commission = Math.round(target.price * (commissionRate / 100));
  if (target.priceNegotiable || target.price <= 0) {
    // Negotiable-price jobs complete cleanly without fixed escrow balance changes
  } else if (target.paymentMethod === 'cash') {
    adjustWallet({
      escrowDelta: 0,
      workerDelta: -commission,
      marketDelta: 0,
      tx: {
        title: `#${target.jobNumber} Nağd sifariş komissiyası (${commissionRate}%)`,
        amount: -commission,
        method: 'cash',
        type: 'cash_commission',
      },
    });
  } else {
    const net = target.price - commission;
    adjustWallet({
      escrowDelta: -target.price,
      workerDelta: net,
      marketDelta: 0,
      tx: {
        title: `#${target.jobNumber} Escrow ödəniş buraxılışı`,
        amount: net,
        method: target.paymentMethod,
        type: 'payout_release',
      },
    });
  }

  const nowIso = new Date().toISOString();
  const updated = current.map((j) =>
    j.id === jobId ? { ...j, status: 'completed' as const, completedAtIso: nowIso } : j
  );
  saveJobs(updated);

  recordAuditEvent({
    actorUid,
    action: 'JOB_COMPLETED_PIN_VERIFIED',
    targetId: jobId,
    summary: `Job #${target.jobNumber} completed with verified handover PIN`,
  });

  return { ok: true, jobs: updated };
}

export function rateCompletedJobWorker(
  jobId: string,
  employerUid: string,
  stars: number,
  comment = '',
  workerId?: string
): JobListing[] {
  const safeStars = Math.max(1, Math.min(5, Math.round(stars)));
  const cleanComment = sanitizeText(comment, 180);
  const nowIso = new Date().toISOString();
  const updated = loadJobs().map((j) => {
    if (j.id !== jobId) return j;
    const targetWorkerId = workerId || j.selectedWorkerId || 'primary';
    return {
      ...j,
      workerRatingGiven: safeStars,
      workerReviewComment: cleanComment || undefined,
      ratedAtIso: nowIso,
      workerRatings: {
        ...(j.workerRatings ?? {}),
        [targetWorkerId]: {
          stars: safeStars,
          comment: cleanComment || undefined,
          ratedAtIso: nowIso,
        },
      },
    };
  });
  saveJobs(updated);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'JOB_RATED',
    targetId: jobId,
    summary: `Employer rated worker ${safeStars}/5 stars for job ${jobId}`,
  });
  return updated;
}

export function markWorkerArrivedAtJob(jobId: string, workerId: string): JobListing[] {
  const nowIso = new Date().toISOString();
  const updated = loadJobs().map((j) =>
    j.id === jobId &&
    j.status === 'assigned' &&
    (j.selectedWorkerId === workerId || j.approvedWorkerIds?.includes(workerId))
      ? { ...j, workerArrivedAtIso: j.workerArrivedAtIso || nowIso }
      : j
  );
  saveJobs(updated);
  playSoundForCategory('notifications');
  recordAuditEvent({
    actorUid: workerId,
    action: 'WORKER_ARRIVED_AT_JOB',
    targetId: jobId,
    summary: `Worker ${workerId} arrived at address for job ${jobId}`,
  });
  return updated;
}

export function acknowledgeWorkerArrivalByEmployer(
  jobId: string,
  employerUid: string
): JobListing[] {
  const nowIso = new Date().toISOString();
  const updated = loadJobs().map((j) =>
    j.id === jobId
      ? {
          ...j,
          employerAckArrivalAtIso: nowIso,
          removedFromPublicMap: true,
        }
      : j
  );
  saveJobs(updated);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'EMPLOYER_ACK_ARRIVAL_MAP_CLEARED',
    targetId: jobId,
    summary: `Employer ${employerUid} acknowledged arrival; job ${jobId} removed from public map`,
  });
  return updated;
}
