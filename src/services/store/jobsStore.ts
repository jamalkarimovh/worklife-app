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
import {
  DELETED_JOB_IDS_KEY,
  JOBS_KEY,
  PERSISTENT_COMPLETED_JOBS_KEY,
  notifyStateChange,
} from './eventBus.ts';
import { issueEmployerFinalReceiptForJob } from './receiptsStore.ts';
import type { JobListing, ProfessionId, WorkerReservation } from './types.ts';
import { adjustWallet } from './walletStore.ts';

const PERSISTENT_INPROGRESS_JOBS_KEY = 'worklife_persistent_inprogress_jobs_v1';

export function loadDeletedJobIds(): Set<string> {
  const raw = storageGet<unknown>(DELETED_JOB_IDS_KEY, []);
  if (!Array.isArray(raw)) return new Set();
  return new Set(raw.filter((id): id is string => typeof id === 'string' && id.trim().length > 0));
}

function recordDeletedJobId(jobId: string): Set<string> {
  const ids = loadDeletedJobIds();
  if (jobId.trim()) {
    ids.add(jobId.trim());
    storageSet(DELETED_JOB_IDS_KEY, Array.from(ids).slice(-1000));
  }
  return ids;
}

export interface WorkerReviewItem {
  id: string;
  jobId: string;
  jobNumber: number;
  jobTitle: string;
  professionId: ProfessionId;
  workerId: string;
  workerName: string;
  workerAvatarUrl?: string;
  employerId: string;
  employerName: string;
  stars: number;
  comment: string;
  ratedAtIso: string;
}

export function formatJobPrice(
  job: Pick<JobListing, 'price' | 'currencySymbol' | 'priceNegotiable'>,
  negotiableLabel = 'Razılaşma yolu ilə'
): string {
  if (job.priceNegotiable) return negotiableLabel;
  return `${job.price} ${job.currencySymbol}`;
}

export function loadJobs(): JobListing[] {
  const deletedIds = loadDeletedJobIds();
  const parsed = storageGet<unknown>(JOBS_KEY, []);
  const rawPrimary = Array.isArray(parsed) ? (parsed as JobListing[]) : [];
  const primary = rawPrimary.filter(
    (j) => j.status === 'completed' || (j.status !== 'cancelled' && !deletedIds.has(j.id))
  );
  const hadStaleCancelled = primary.length !== rawPrimary.length;

  const backupRaw = storageGet<unknown>(PERSISTENT_INPROGRESS_JOBS_KEY, []);
  const backup = Array.isArray(backupRaw)
    ? (backupRaw as JobListing[]).filter((b) => b.status === 'assigned' && !deletedIds.has(b.id))
    : [];
  const completedRaw = storageGet<unknown>(PERSISTENT_COMPLETED_JOBS_KEY, []);
  const completedBackup = Array.isArray(completedRaw) ? (completedRaw as JobListing[]) : [];

  const existingIds = new Set(primary.map((j) => j.id));
  const restoredInProgress = backup.filter((b) => b.status === 'assigned' && !existingIds.has(b.id));
  for (const r of restoredInProgress) existingIds.add(r.id);
  const restoredCompleted = completedBackup.filter(
    (c) => c.status === 'completed' && !existingIds.has(c.id)
  );

  if (!hadStaleCancelled && restoredInProgress.length === 0 && restoredCompleted.length === 0) {
    return primary;
  }

  const merged = [...restoredInProgress, ...primary, ...restoredCompleted];
  storageSet(JOBS_KEY, merged);
  if (hadStaleCancelled) {
    storageSet(
      PERSISTENT_INPROGRESS_JOBS_KEY,
      merged.filter((j) => j.status === 'assigned')
    );
  }
  return merged;
}

export function loadProtectedCompletedJobs(): JobListing[] {
  const allJobs = loadJobs();
  const fromJobs = allJobs.filter((j) => j.status === 'completed');
  const archiveRaw = storageGet<unknown>(PERSISTENT_COMPLETED_JOBS_KEY, []);
  const fromArchive = Array.isArray(archiveRaw)
    ? (archiveRaw as JobListing[]).filter((j) => j.status === 'completed')
    : [];
  const byId = new Map<string, JobListing>();
  for (const item of fromArchive) byId.set(item.id, item);
  for (const item of fromJobs) byId.set(item.id, item);
  return Array.from(byId.values()).sort((a, b) =>
    (b.completedAtIso || b.createdAtIso).localeCompare(a.completedAtIso || a.createdAtIso)
  );
}

export function saveJobs(jobs: JobListing[]): void {
  const deletedIds = loadDeletedJobIds();
  // Never allow deleting previously completed jobs (immutable archive protection)
  const archiveRaw = storageGet<unknown>(PERSISTENT_COMPLETED_JOBS_KEY, []);
  const existingCompleted = Array.isArray(archiveRaw)
    ? (archiveRaw as JobListing[]).filter((j) => j.status === 'completed')
    : [];

  // Auto-strip any cancelled or tombstoned non-completed jobs so they never linger
  const cleanIncoming = jobs.filter(
    (j) => j.status === 'completed' || (j.status !== 'cancelled' && !deletedIds.has(j.id))
  );

  const nextById = new Map<string, JobListing>();
  for (const job of cleanIncoming) {
    nextById.set(job.id, job);
  }
  const mergedJobs = [...cleanIncoming];
  for (const prevDone of existingCompleted) {
    const incoming = nextById.get(prevDone.id);
    if (!incoming) {
      mergedJobs.push(prevDone);
    } else if (incoming.status !== 'completed') {
      const idx = mergedJobs.findIndex((j) => j.id === prevDone.id);
      if (idx >= 0) {
        mergedJobs[idx] = { ...incoming, ...prevDone, status: 'completed' };
      }
    }
  }

  const allCompleted = mergedJobs.filter((j) => j.status === 'completed');
  storageSet(JOBS_KEY, mergedJobs);
  storageSet(
    PERSISTENT_INPROGRESS_JOBS_KEY,
    mergedJobs.filter((j) => j.status === 'assigned')
  );
  storageSet(PERSISTENT_COMPLETED_JOBS_KEY, allCompleted);
  notifyStateChange();
}

export function loadAllWorkerReviews(): WorkerReviewItem[] {
  const completed = loadProtectedCompletedJobs();
  const reviews: WorkerReviewItem[] = [];
  for (const job of completed) {
    const ratingsMap = job.workerRatings ?? {};
    const ratingEntries = Object.entries(ratingsMap);
    if (ratingEntries.length > 0) {
      for (const [workerId, entry] of ratingEntries) {
        const res = job.reservations.find((r) => r.workerId === workerId);
        reviews.push({
          id: `${job.id}:${workerId}`,
          jobId: job.id,
          jobNumber: job.jobNumber,
          jobTitle: job.title,
          professionId: job.professionId,
          workerId,
          workerName: res?.workerName || 'Usta',
          workerAvatarUrl: res?.avatarUrl,
          employerId: job.employerId,
          employerName: job.employerName,
          stars: entry.stars,
          comment: entry.comment || '',
          ratedAtIso: entry.ratedAtIso || job.ratedAtIso || job.completedAtIso || job.createdAtIso,
        });
      }
    } else if (job.workerRatingGiven) {
      const approved = job.reservations.find(
        (r) => r.status === 'approved' || r.workerId === job.selectedWorkerId
      );
      reviews.push({
        id: `${job.id}:${job.selectedWorkerId || 'primary'}`,
        jobId: job.id,
        jobNumber: job.jobNumber,
        jobTitle: job.title,
        professionId: job.professionId,
        workerId: job.selectedWorkerId || 'primary',
        workerName: approved?.workerName || 'Usta',
        workerAvatarUrl: approved?.avatarUrl,
        employerId: job.employerId,
        employerName: job.employerName,
        stars: job.workerRatingGiven,
        comment: job.workerReviewComment || '',
        ratedAtIso: job.ratedAtIso || job.completedAtIso || job.createdAtIso,
      });
    }
  }
  return reviews.sort((a, b) => b.ratedAtIso.localeCompare(a.ratedAtIso));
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
  photoDataUrls?: string[];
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
    photoDataUrl: params.photoDataUrl ?? params.photoDataUrls?.[0],
    photoDataUrls:
      params.photoDataUrls && params.photoDataUrls.length > 0
        ? params.photoDataUrls.slice(0, 4)
        : params.photoDataUrl
          ? [params.photoDataUrl]
          : undefined,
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

export function updateJobListing(
  jobId: string,
  employerUid: string,
  patch: {
    professionId?: ProfessionId;
    title?: string;
    exactAddressNote?: string;
    exactCoords?: Coordinates;
    price?: number;
    priceNegotiable?: boolean;
    paymentMethod?: PaymentMethodId;
    paymentMethods?: PaymentMethodId[];
    urgent?: boolean;
    photoDataUrl?: string;
    photoDataUrls?: string[];
  }
): JobListing[] {
  const policy = getActivePolicy();
  const updated = loadJobs().map((job) => {
    if (job.id !== jobId || job.status !== 'open') return job;
    const nextNegotiable =
      patch.priceNegotiable !== undefined ? Boolean(patch.priceNegotiable) : Boolean(job.priceNegotiable);
    const nextPrice = nextNegotiable
      ? 0
      : patch.price !== undefined
        ? Math.min(policy.maxSingleJobPriceAzn, Math.max(10, Math.round(patch.price)))
        : job.price;
    const nextMethods =
      patch.paymentMethods && patch.paymentMethods.length > 0
        ? patch.paymentMethods
        : patch.paymentMethod
          ? [patch.paymentMethod]
          : job.paymentMethods ?? [job.paymentMethod];
    const nextCoords = patch.exactCoords ?? job.exactCoords;
    const nextPhotos =
      patch.photoDataUrls !== undefined
        ? patch.photoDataUrls.slice(0, 4)
        : patch.photoDataUrl !== undefined
          ? patch.photoDataUrl
            ? [patch.photoDataUrl]
            : []
          : job.photoDataUrls;

    return {
      ...job,
      professionId: patch.professionId ?? job.professionId,
      title: patch.title !== undefined ? sanitizeText(patch.title, 200) || job.title : job.title,
      exactAddressNote:
        patch.exactAddressNote !== undefined
          ? sanitizeText(patch.exactAddressNote, 180) || job.exactAddressNote
          : job.exactAddressNote,
      exactCoords: nextCoords,
      approxCoords: patch.exactCoords
        ? generateApproximateCoords(nextCoords, job.jobNumber)
        : job.approxCoords,
      price: nextPrice,
      priceNegotiable: nextNegotiable,
      paymentMethod: nextMethods[0] ?? job.paymentMethod,
      paymentMethods: nextMethods,
      urgent: patch.urgent !== undefined ? Boolean(patch.urgent) : job.urgent,
      photoDataUrl: nextPhotos ? nextPhotos[0] : job.photoDataUrl,
      photoDataUrls: nextPhotos && nextPhotos.length > 0 ? nextPhotos : undefined,
    };
  });

  saveJobs(updated);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'JOB_UPDATED',
    targetId: jobId,
    summary: `Employer updated open job ${jobId}`,
  });
  return updated;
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

export function updateWorkerLiveCoords(
  workerId: string,
  coords: Coordinates
): JobListing[] {
  if (
    !workerId ||
    !Number.isFinite(coords.lat) ||
    !Number.isFinite(coords.lng) ||
    (Math.abs(coords.lat) < 0.0001 && Math.abs(coords.lng) < 0.0001)
  ) {
    return loadJobs();
  }
  const current = loadJobs();
  let changed = false;
  const updated = current.map((job) => {
    if (job.status !== 'open' && job.status !== 'assigned') return job;
    const hasMatch = job.reservations.some(
      (r) => r.workerId === workerId && (r.status === 'pending' || r.status === 'approved')
    );
    if (!hasMatch) return job;
    const nextReservations = job.reservations.map((r) => {
      if (r.workerId !== workerId || (r.status !== 'pending' && r.status !== 'approved')) {
        return r;
      }
      const prevLat = r.workerCoords?.lat ?? 0;
      const prevLng = r.workerCoords?.lng ?? 0;
      if (Math.abs(prevLat - coords.lat) < 0.00005 && Math.abs(prevLng - coords.lng) < 0.00005) {
        return r;
      }
      changed = true;
      return {
        ...r,
        workerCoords: {
          lat: Number(coords.lat.toFixed(5)),
          lng: Number(coords.lng.toFixed(5)),
        },
      };
    });
    return changed ? { ...job, reservations: nextReservations } : job;
  });

  if (changed) {
    saveJobs(updated);
  }
  return updated;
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
  return cancelJobListing(jobId, employerUid);
}

export function cancelJobListing(jobId: string, employerUid: string): JobListing[] {
  // Completed jobs are strictly immutable and can never be deleted
  const current = loadJobs();
  const target = current.find((j) => j.id === jobId);
  if (target?.status === 'completed') {
    return current;
  }
  recordDeletedJobId(jobId);
  const jobs = current.filter(
    (job) => job.status === 'completed' || (job.id !== jobId && job.status !== 'cancelled')
  );
  saveJobs(jobs);
  recordAuditEvent({
    actorUid: employerUid,
    action: 'JOB_CANCELLED',
    targetId: jobId,
    summary: `Job ${jobId} automatically closed and permanently removed from system`,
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
  issueEmployerFinalReceiptForJob(jobId);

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
  const baseJobs = loadJobs();
  const hasInBase = baseJobs.some((j) => j.id === jobId);
  const sourceJobs = hasInBase
    ? baseJobs
    : [
        ...baseJobs,
        ...loadProtectedCompletedJobs().filter((j) => j.id === jobId),
      ];
  const updated = sourceJobs.map((j) => {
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

export function rateCompletedJobEmployer(
  jobId: string,
  workerUid: string,
  stars: number,
  comment = ''
): JobListing[] {
  const safeStars = Math.max(1, Math.min(5, Math.round(stars)));
  const cleanComment = sanitizeText(comment, 180);
  const nowIso = new Date().toISOString();
  const updated = loadJobs().map((j) => {
    if (j.id !== jobId) return j;
    return {
      ...j,
      employerRatingGiven: safeStars,
      employerReviewComment: cleanComment || undefined,
      employerRatedAtIso: nowIso,
    };
  });
  saveJobs(updated);
  recordAuditEvent({
    actorUid: workerUid,
    action: 'EMPLOYER_RATED',
    targetId: jobId,
    summary: `Worker rated employer ${safeStars}/5 stars for job ${jobId}`,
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
