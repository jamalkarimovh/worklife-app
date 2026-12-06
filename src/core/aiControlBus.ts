import { recordAuditEvent, type AuditAction } from './auditLedger.ts';
import { storageGet, storageRemove, storageSet } from './storage.ts';

export type AiEventCategory =
  | 'auth'
  | 'job_lifecycle'
  | 'escrow_payment'
  | 'company_compliance'
  | 'policy_override'
  | 'security';

export interface AiTelemetryEvent {
  id: string;
  timestampIso: string;
  category: AiEventCategory;
  eventType: string;
  actorUid: string;
  targetId: string;
  tenantId?: string;
  amountAzn?: number;
  metadata?: Record<string, string | number | boolean>;
  riskScore: number;
  riskSeverity: 'low' | 'medium' | 'high' | 'critical';
  riskFlags: string[];
  recommendedAction: 'allow' | 'flag_for_review' | 'block_and_escalate';
}

export interface AiRiskAssessment {
  riskScore: number;
  riskSeverity: 'low' | 'medium' | 'high' | 'critical';
  riskFlags: string[];
  recommendedAction: 'allow' | 'flag_for_review' | 'block_and_escalate';
}

export interface AiSupervisorAdapter {
  id: string;
  name: string;
  evaluate: (input: {
    category: AiEventCategory;
    eventType: string;
    actorUid: string;
    targetId: string;
    amountAzn?: number;
    metadata?: Record<string, string | number | boolean>;
  }) => AiRiskAssessment;
}

export interface AiWebhookSubscription {
  id: string;
  url: string;
  events: string[];
  createdAtIso: string;
  active: boolean;
}

const TELEMETRY_KEY = 'worklife_ai_telemetry_v3';
const WEBHOOKS_KEY = 'worklife_ai_webhooks_v3';
const MAX_TELEMETRY_EVENTS = 300;

let nodeTelemetry: AiTelemetryEvent[] = [];
let nodeWebhooks: AiWebhookSubscription[] = [];

/**
 * Built-in deterministic risk heuristic adapter active until external AI models attach.
 */
export const HeuristicRiskAdapter: AiSupervisorAdapter = {
  id: 'worklife_builtin_heuristic_v1',
  name: 'WorkLife Heuristic Risk & Fraud Engine',
  evaluate(input) {
    let score = 5;
    const flags: string[] = [];

    if (typeof input.amountAzn === 'number' && input.amountAzn > 2000) {
      score += 55;
      flags.push('HIGH_VALUE_THRESHOLD_EXCEEDED');
    }
    if (input.eventType === 'PIN_VERIFICATION_FAILED') {
      score += 65;
      flags.push('REPEATED_OR_INVALID_HANDOVER_PIN');
    }
    if (input.eventType === 'RAPID_JOB_CANCELLATION') {
      score += 50;
      flags.push('RAPID_CANCELLATION_PATTERN');
    }
    if (input.eventType === 'INVALID_VOEN_ATTEMPT') {
      score += 60;
      flags.push('INVALID_TAX_ID_VOEN');
    }
    if (input.eventType === 'SUSPENDED_ENTITY_ATTEMPT') {
      score += 85;
      flags.push('SUSPENDED_ACTOR_BLOCKED');
    }
    if (input.category === 'policy_override') {
      score += 40;
      flags.push('REMOTE_POLICY_INTERVENTION');
    }
    if (input.metadata?.invalidSignature === true) {
      score += 75;
      flags.push('ESIGN_VERIFICATION_FAILURE');
    }

    const bounded = Math.min(100, score);
    const riskSeverity: AiRiskAssessment['riskSeverity'] =
      bounded >= 80
        ? 'critical'
        : bounded >= 55
          ? 'high'
          : bounded >= 30
            ? 'medium'
            : 'low';
    const recommendedAction: AiRiskAssessment['recommendedAction'] =
      bounded >= 80
        ? 'block_and_escalate'
        : bounded >= 55
          ? 'flag_for_review'
          : 'allow';

    return {
      riskScore: bounded,
      riskSeverity,
      riskFlags: flags,
      recommendedAction,
    };
  },
};

let activeAdapter: AiSupervisorAdapter = HeuristicRiskAdapter;

export function registerAiAdapter(adapter: AiSupervisorAdapter): void {
  activeAdapter = adapter;
}

export function resetAiAdapter(): void {
  activeAdapter = HeuristicRiskAdapter;
}

function readRawTelemetry(): AiTelemetryEvent[] {
  if (typeof window === 'undefined') return nodeTelemetry;
  const list = storageGet<AiTelemetryEvent[]>(TELEMETRY_KEY, []);
  return Array.isArray(list) ? list : [];
}

function writeRawTelemetry(list: AiTelemetryEvent[]): void {
  const trimmed = list.slice(0, MAX_TELEMETRY_EVENTS);
  if (typeof window === 'undefined') {
    nodeTelemetry = trimmed;
    return;
  }
  storageSet(TELEMETRY_KEY, trimmed);
}

export function emitTelemetryEvent(input: {
  category: AiEventCategory;
  eventType: string;
  actorUid: string;
  targetId: string;
  tenantId?: string;
  amountAzn?: number;
  metadata?: Record<string, string | number | boolean>;
}): AiTelemetryEvent {
  const assessment = activeAdapter.evaluate(input);
  const event: AiTelemetryEvent = {
    id: `ai-evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestampIso: new Date().toISOString(),
    category: input.category,
    eventType: input.eventType,
    actorUid: input.actorUid,
    targetId: input.targetId,
    tenantId: input.tenantId,
    amountAzn: input.amountAzn,
    metadata: input.metadata,
    ...assessment,
  };

  writeRawTelemetry([event, ...readRawTelemetry()]);

  if (event.riskScore >= 55) {
    const action: AuditAction = 'AI_ANOMALY_FLAGGED';
    recordAuditEvent({
      actorUid: 'ai-supervisor-bus',
      action,
      targetId: input.targetId,
      tenantId: input.tenantId,
      entityType: input.category,
      severity: event.riskSeverity === 'critical' ? 'critical' : 'warning',
      source: 'ai',
      summary: `AI anomaly [${event.eventType}] score=${event.riskScore} flags=${event.riskFlags.join(',')}`,
    });
  }

  return event;
}

export function readTelemetryEvents(limit = 50): AiTelemetryEvent[] {
  return readRawTelemetry().slice(0, limit);
}

export function readAiAnomalies(minRiskScore = 55): AiTelemetryEvent[] {
  return readRawTelemetry().filter((e) => e.riskScore >= minRiskScore);
}

/**
 * Validates outbound webhook URLs against SSRF (requires HTTPS, rejects loopback/private/link-local hosts).
 */
export function validateWebhookUrl(rawUrl: string): { ok: boolean; reason?: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') {
      return { ok: false, reason: 'HTTPS_REQUIRED' };
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      host === 'localhost' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return { ok: false, reason: 'PRIVATE_OR_LOCAL_HOST_BLOCKED' };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'INVALID_URL' };
  }
}

export function registerWebhookSubscription(params: {
  url: string;
  events: string[];
}): { ok: boolean; subscription?: AiWebhookSubscription; error?: string } {
  const check = validateWebhookUrl(params.url);
  if (!check.ok) {
    return { ok: false, error: check.reason };
  }
  const sub: AiWebhookSubscription = {
    id: `wh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    url: params.url.trim(),
    events: params.events.length > 0 ? params.events : ['*'],
    createdAtIso: new Date().toISOString(),
    active: true,
  };
  const existing = listWebhookSubscriptions();
  const next = [sub, ...existing.filter((w) => w.url !== sub.url)];
  if (typeof window === 'undefined') {
    nodeWebhooks = next;
  } else {
    storageSet(WEBHOOKS_KEY, next);
  }
  return { ok: true, subscription: sub };
}

export function listWebhookSubscriptions(): AiWebhookSubscription[] {
  if (typeof window === 'undefined') return nodeWebhooks;
  const stored = storageGet<AiWebhookSubscription[]>(WEBHOOKS_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

/**
 * Produces deterministic HMAC-style hex signature over canonical JSON payload for webhook consumers.
 */
export async function signWebhookPayload(payload: string, secret: string): Promise<string> {
  if (
    typeof crypto !== 'undefined' &&
    crypto.subtle &&
    typeof TextEncoder !== 'undefined'
  ) {
    try {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
      return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Fallback below
    }
  }
  let h = 0x811c9dc5;
  const combined = `${secret}:${payload}`;
  for (let i = 0; i < combined.length; i += 1) {
    h ^= combined.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function clearAiTelemetry(): void {
  nodeTelemetry = [];
  nodeWebhooks = [];
  storageRemove(TELEMETRY_KEY);
  storageRemove(WEBHOOKS_KEY);
}
