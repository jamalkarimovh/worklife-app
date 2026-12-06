import { emitTelemetryEvent } from './aiControlBus.ts';
import { recordAuditEvent } from './auditLedger.ts';
import {
  COUNTRIES,
  DEFAULT_FEATURE_FLAGS,
  type FeatureFlags,
  type PaymentMethodId,
} from './countryConfig.ts';
import { storageGet, storageRemove, storageSet } from './storage.ts';

export interface WorkLifeRuntimePolicy {
  version: number;
  updatedAtIso: string;
  updatedBy: string;
  reason?: string;
  taxYear: 2026;
  commissionRatePercent: number;
  maxSingleJobPriceAzn: number;
  maxDailyWithdrawAzn: number;
  enabledPaymentRails: PaymentMethodId[];
  featureFlags: FeatureFlags;
  suspendedEntityIds: string[];
  maintenanceMode: boolean;
}

const POLICY_STORAGE_KEY = 'worklife_runtime_policy_v3';
const POLICY_HISTORY_KEY = 'worklife_runtime_policy_history_v3';

export function buildDefaultPolicy(): WorkLifeRuntimePolicy {
  return {
    version: 1,
    updatedAtIso: new Date().toISOString(),
    updatedBy: 'system-default',
    taxYear: 2026,
    commissionRatePercent: COUNTRIES.AZ.commissionRatePercent,
    maxSingleJobPriceAzn: 25_000,
    maxDailyWithdrawAzn: 10_000,
    enabledPaymentRails: [...COUNTRIES.AZ.supportedPayments],
    featureFlags: { ...DEFAULT_FEATURE_FLAGS },
    suspendedEntityIds: [],
    maintenanceMode: false,
  };
}

let nodePolicy: WorkLifeRuntimePolicy = buildDefaultPolicy();
let nodeHistory: WorkLifeRuntimePolicy[] = [];

export function getActivePolicy(): WorkLifeRuntimePolicy {
  if (typeof window === 'undefined') {
    return nodePolicy;
  }
  const stored = storageGet<WorkLifeRuntimePolicy | null>(POLICY_STORAGE_KEY, null);
  if (!stored || typeof stored.commissionRatePercent !== 'number') {
    return buildDefaultPolicy();
  }
  return stored;
}

function savePolicy(policy: WorkLifeRuntimePolicy, history: WorkLifeRuntimePolicy[]): void {
  if (typeof window === 'undefined') {
    nodePolicy = policy;
    nodeHistory = history.slice(0, 25);
    return;
  }
  storageSet(POLICY_STORAGE_KEY, policy);
  storageSet(POLICY_HISTORY_KEY, history.slice(0, 25));
}

function readPolicyHistory(): WorkLifeRuntimePolicy[] {
  if (typeof window === 'undefined') return nodeHistory;
  const hist = storageGet<WorkLifeRuntimePolicy[]>(POLICY_HISTORY_KEY, []);
  return Array.isArray(hist) ? hist : [];
}

export interface PolicyOverridePatch {
  commissionRatePercent?: number;
  maxSingleJobPriceAzn?: number;
  maxDailyWithdrawAzn?: number;
  enabledPaymentRails?: PaymentMethodId[];
  featureFlags?: Partial<FeatureFlags>;
  maintenanceMode?: boolean;
  reason?: string;
}

/**
 * Applies a live policy override (designed for future BigEye Director control plane).
 */
export function applyBigEyePolicyOverride(
  patch: PolicyOverridePatch,
  actor = 'bigeye-director'
): WorkLifeRuntimePolicy {
  const current = getActivePolicy();
  const nextCommission =
    patch.commissionRatePercent !== undefined
      ? Math.max(0, Math.min(35, patch.commissionRatePercent))
      : current.commissionRatePercent;
  const nextMaxJob =
    patch.maxSingleJobPriceAzn !== undefined
      ? Math.max(50, patch.maxSingleJobPriceAzn)
      : current.maxSingleJobPriceAzn;
  const nextMaxWithdraw =
    patch.maxDailyWithdrawAzn !== undefined
      ? Math.max(50, patch.maxDailyWithdrawAzn)
      : current.maxDailyWithdrawAzn;

  const next: WorkLifeRuntimePolicy = {
    ...current,
    version: current.version + 1,
    updatedAtIso: new Date().toISOString(),
    updatedBy: actor,
    reason: patch.reason,
    commissionRatePercent: nextCommission,
    maxSingleJobPriceAzn: nextMaxJob,
    maxDailyWithdrawAzn: nextMaxWithdraw,
    enabledPaymentRails: patch.enabledPaymentRails ?? current.enabledPaymentRails,
    featureFlags: {
      ...current.featureFlags,
      ...(patch.featureFlags ?? {}),
    },
    maintenanceMode:
      patch.maintenanceMode !== undefined ? patch.maintenanceMode : current.maintenanceMode,
  };

  savePolicy(next, [current, ...readPolicyHistory()]);

  recordAuditEvent({
    actorUid: actor,
    action: 'POLICY_OVERRIDE_APPLIED',
    targetId: `policy-v${next.version}`,
    entityType: 'policy',
    severity: 'critical',
    source: 'bigeye',
    summary: `Policy v${next.version} applied (commission=${next.commissionRatePercent}%, maintenance=${next.maintenanceMode})`,
  });

  emitTelemetryEvent({
    category: 'policy_override',
    eventType: 'BIGEYE_POLICY_OVERRIDE',
    actorUid: actor,
    targetId: `policy-v${next.version}`,
    metadata: {
      version: next.version,
      commissionRatePercent: next.commissionRatePercent,
    },
  });

  return next;
}

export function rollbackPolicy(actor = 'bigeye-director'): {
  ok: boolean;
  policy: WorkLifeRuntimePolicy;
} {
  const history = readPolicyHistory();
  if (history.length === 0) {
    return { ok: false, policy: getActivePolicy() };
  }
  const [previous, ...rest] = history;
  const restored: WorkLifeRuntimePolicy = {
    ...previous,
    version: getActivePolicy().version + 1,
    updatedAtIso: new Date().toISOString(),
    updatedBy: actor,
    reason: 'Rollback to previous policy snapshot',
  };
  savePolicy(restored, rest);
  recordAuditEvent({
    actorUid: actor,
    action: 'POLICY_OVERRIDE_APPLIED',
    targetId: `policy-v${restored.version}`,
    entityType: 'policy',
    severity: 'warning',
    source: 'bigeye',
    summary: `Policy rolled back to version v${restored.version}`,
  });
  return { ok: true, policy: restored };
}

/**
 * Suspends or reactivates any company/user entity from BigEye Audit/Director controls.
 */
export function setEntitySuspension(
  entityId: string,
  suspended: boolean,
  reason: string,
  actor = 'bigeye-audit'
): WorkLifeRuntimePolicy {
  const current = getActivePolicy();
  const nextIds = suspended
    ? Array.from(new Set([...current.suspendedEntityIds, entityId]))
    : current.suspendedEntityIds.filter((id) => id !== entityId);

  const next: WorkLifeRuntimePolicy = {
    ...current,
    version: current.version + 1,
    updatedAtIso: new Date().toISOString(),
    updatedBy: actor,
    reason,
    suspendedEntityIds: nextIds,
  };
  savePolicy(next, [current, ...readPolicyHistory()]);

  recordAuditEvent({
    actorUid: actor,
    action: 'ENTITY_STATUS_OVERRIDDEN',
    targetId: entityId,
    entityType: 'entity',
    severity: suspended ? 'critical' : 'info',
    source: 'bigeye',
    summary: `Entity ${entityId} ${suspended ? 'SUSPENDED' : 'REACTIVATED'}: ${reason}`,
  });

  return next;
}

export function isEntitySuspended(entityId: string | undefined): boolean {
  if (!entityId) return false;
  return getActivePolicy().suspendedEntityIds.includes(entityId);
}

export function resetPolicyToDefaults(): WorkLifeRuntimePolicy {
  const fresh = buildDefaultPolicy();
  nodePolicy = fresh;
  nodeHistory = [];
  storageRemove(POLICY_STORAGE_KEY);
  storageRemove(POLICY_HISTORY_KEY);
  return fresh;
}
