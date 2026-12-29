import { recordAuditEvent } from '../../core/auditLedger.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { archiveRecordItem } from './archiveStore.ts';
import { notifyStateChange } from './eventBus.ts';

export const SECURITY_SOC_STATE_KEY = 'worklife_security_soc_v1';

export type SecuritySeverity = 'critical' | 'high' | 'medium' | 'low';
export type SecurityThreatType =
  | 'brute_force'
  | 'rate_limit'
  | 'xss_attempt'
  | 'suspicious_ip'
  | 'unauthorized_access'
  | 'audit_tamper'
  | 'ddos_spike'
  | 'policy_violation';

export const SECURITY_THREAT_LABELS: Record<SecurityThreatType, string> = {
  brute_force: 'Brute-Force Giriş Cəhdi',
  rate_limit: 'Rate-Limit Aşımı',
  xss_attempt: 'XSS / Skript İnyeksiyası',
  suspicious_ip: 'Şübhəli IP Fəaliyyəti',
  unauthorized_access: 'İcazəsiz Giriş Cəhdi',
  audit_tamper: 'Audit Zənciri Pozuntusu',
  ddos_spike: 'DDoS / Trafik Sıçrayışı',
  policy_violation: 'Təhlükəsizlik Siyasəti Pozuntusu',
};

export const SECURITY_SEVERITY_LABELS: Record<SecuritySeverity, string> = {
  critical: 'Kritik',
  high: 'Yüksək',
  medium: 'Orta',
  low: 'Aşağı',
};

export interface SecurityIncidentItem {
  id: string;
  code: string;
  type: SecurityThreatType;
  severity: SecuritySeverity;
  title: string;
  details: string;
  sourceIp: string;
  targetActor?: string;
  status: 'open' | 'investigating' | 'mitigated' | 'closed';
  detectedAtIso: string;
  resolvedAtIso?: string;
  resolvedBy?: string;
}

export interface BlockedIpEntry {
  id: string;
  ip: string;
  reason: string;
  blockedBy: string;
  blockedAtIso: string;
  active: boolean;
  expiresLabel: string;
}

export interface SecuritySocState {
  lockdownEnabled: boolean;
  lockdownReason?: string;
  lockdownUpdatedAtIso?: string;
  firewallStrictMode: boolean;
  xssGuardActive: boolean;
  rateLimitRpm: number;
  incidents: SecurityIncidentItem[];
  blockedIps: BlockedIpEntry[];
}

const DEFAULT_SOC_STATE: SecuritySocState = {
  lockdownEnabled: false,
  firewallStrictMode: true,
  xssGuardActive: true,
  rateLimitRpm: 120,
  incidents: [],
  blockedIps: [],
};

export function loadSecuritySocState(): SecuritySocState {
  const raw = storageGet<Partial<SecuritySocState> | null>(SECURITY_SOC_STATE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SOC_STATE, incidents: [], blockedIps: [] };
  }
  return {
    lockdownEnabled: Boolean(raw.lockdownEnabled),
    lockdownReason: typeof raw.lockdownReason === 'string' ? raw.lockdownReason : undefined,
    lockdownUpdatedAtIso:
      typeof raw.lockdownUpdatedAtIso === 'string' ? raw.lockdownUpdatedAtIso : undefined,
    firewallStrictMode: raw.firewallStrictMode !== false,
    xssGuardActive: raw.xssGuardActive !== false,
    rateLimitRpm: Math.max(20, Math.min(2000, Number(raw.rateLimitRpm) || 120)),
    incidents: Array.isArray(raw.incidents) ? raw.incidents : [],
    blockedIps: Array.isArray(raw.blockedIps) ? raw.blockedIps : [],
  };
}

function saveSecuritySocState(next: SecuritySocState): void {
  storageSet(SECURITY_SOC_STATE_KEY, next);
  notifyStateChange();
}

export function createSecurityIncident(
  input: {
    type: SecurityThreatType;
    severity: SecuritySeverity;
    title: string;
    details: string;
    sourceIp: string;
    targetActor?: string;
  },
  actorUid: string
): SecurityIncidentItem {
  const state = loadSecuritySocState();
  const code = `SOC-${new Date().getFullYear()}-${String(state.incidents.length + 101).padStart(3, '0')}`;
  const incident: SecurityIncidentItem = {
    id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    code,
    type: input.type,
    severity: input.severity,
    title: sanitizeText(input.title, 140) || SECURITY_THREAT_LABELS[input.type],
    details: sanitizeText(input.details, 360),
    sourceIp: sanitizeText(input.sourceIp, 64) || '0.0.0.0',
    targetActor: input.targetActor ? sanitizeText(input.targetActor, 80) : undefined,
    status: 'open',
    detectedAtIso: new Date().toISOString(),
  };

  saveSecuritySocState({ ...state, incidents: [incident, ...state.incidents] });

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    severity: input.severity === 'critical' || input.severity === 'high' ? 'critical' : 'warning',
    actorUid,
    targetId: code,
    summary: `SOC hadisəsi (${code}): ${incident.title} · IP: ${incident.sourceIp}`,
  });

  return incident;
}

export function updateSecurityIncidentStatus(
  id: string,
  status: SecurityIncidentItem['status'],
  actorUid: string,
  actorName: string
): SecuritySocState {
  const state = loadSecuritySocState();
  const target = state.incidents.find((i) => i.id === id);
  if (!target) return state;

  const isClosedOrMitigated = status === 'closed' || status === 'mitigated';
  const nextIncidents = state.incidents.map((i) =>
    i.id === id
      ? {
          ...i,
          status,
          resolvedAtIso: isClosedOrMitigated ? new Date().toISOString() : i.resolvedAtIso,
          resolvedBy: isClosedOrMitigated ? sanitizeText(actorName, 80) : i.resolvedBy,
        }
      : i
  );
  const next = { ...state, incidents: nextIncidents };
  saveSecuritySocState(next);

  if (status === 'closed') {
    archiveRecordItem(
      {
        refCode: target.code,
        category: 'security',
        title: `Bağlanmış SOC Hadisəsi: ${target.title}`,
        summary: `Növ: ${SECURITY_THREAT_LABELS[target.type]} · IP: ${target.sourceIp} · ${target.details}`,
        sourceRole: 'Təhlükəsizlik (SOC)',
        actorName,
        tags: ['təhlükəsizlik', target.severity, target.type],
        origin: 'system_sync',
      },
      actorUid
    );
  }

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: target.code,
    summary: `SOC status yeniləndi (${target.code}): ${status}`,
  });

  return next;
}

export function blockIpAddress(
  ip: string,
  reason: string,
  actorUid: string,
  actorName: string,
  expiresLabel = '24 saat'
): BlockedIpEntry | null {
  const cleanIp = sanitizeText(ip, 64);
  if (!cleanIp) return null;
  const state = loadSecuritySocState();
  const existing = state.blockedIps.find((b) => b.ip === cleanIp && b.active);
  if (existing) return existing;

  const entry: BlockedIpEntry = {
    id: `ipb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ip: cleanIp,
    reason: sanitizeText(reason, 200) || 'SOC təhlükəsizlik bloku',
    blockedBy: sanitizeText(actorName, 80),
    blockedAtIso: new Date().toISOString(),
    active: true,
    expiresLabel: sanitizeText(expiresLabel, 40),
  };

  saveSecuritySocState({ ...state, blockedIps: [entry, ...state.blockedIps] });

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    severity: 'warning',
    actorUid,
    targetId: cleanIp,
    summary: `IP bloklandı: ${cleanIp} · ${entry.reason}`,
  });

  return entry;
}

export function unblockIpAddress(id: string, actorUid: string): SecuritySocState {
  const state = loadSecuritySocState();
  const target = state.blockedIps.find((b) => b.id === id);
  if (!target) return state;
  const next = {
    ...state,
    blockedIps: state.blockedIps.map((b) => (b.id === id ? { ...b, active: false } : b)),
  };
  saveSecuritySocState(next);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: target.ip,
    summary: `IP bloku qaldırıldı: ${target.ip}`,
  });
  return next;
}

export function toggleSecurityLockdown(
  enabled: boolean,
  reason: string,
  actorUid: string
): SecuritySocState {
  const state = loadSecuritySocState();
  const next: SecuritySocState = {
    ...state,
    lockdownEnabled: enabled,
    lockdownReason: enabled ? sanitizeText(reason, 220) || 'SOC Fövqəladə Kilid' : undefined,
    lockdownUpdatedAtIso: new Date().toISOString(),
  };
  saveSecuritySocState(next);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    severity: enabled ? 'critical' : 'info',
    actorUid,
    targetId: 'system_lockdown',
    summary: enabled
      ? `FÖVQƏLADƏ KİLİD AKTİV EDİLDİ: ${next.lockdownReason}`
      : 'Fövqəladə kilid rejimi söndürüldü.',
  });
  return next;
}

export function updateSecurityDefensePolicy(
  patch: Partial<Pick<SecuritySocState, 'firewallStrictMode' | 'xssGuardActive' | 'rateLimitRpm'>>,
  actorUid: string
): SecuritySocState {
  const state = loadSecuritySocState();
  const next: SecuritySocState = {
    ...state,
    firewallStrictMode:
      patch.firewallStrictMode !== undefined ? patch.firewallStrictMode : state.firewallStrictMode,
    xssGuardActive:
      patch.xssGuardActive !== undefined ? patch.xssGuardActive : state.xssGuardActive,
    rateLimitRpm:
      patch.rateLimitRpm !== undefined
        ? Math.max(20, Math.min(2000, Number(patch.rateLimitRpm) || 120))
        : state.rateLimitRpm,
  };
  saveSecuritySocState(next);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: 'soc_policy',
    summary: `SOC müdafiə siyasəti yeniləndi (FW: ${next.firewallStrictMode ? 'Sərt' : 'Normal'}, XSS: ${next.xssGuardActive ? 'Aktiv' : 'Passiv'}, RL: ${next.rateLimitRpm} rpm)`,
  });
  return next;
}

export function exportSecuritySocReportJson(
  state: SecuritySocState,
  auditChainValid: boolean,
  auditEventCount: number
): string {
  return JSON.stringify(
    {
      exportedAtIso: new Date().toISOString(),
      auditChainValid,
      auditEventCount,
      lockdownEnabled: state.lockdownEnabled,
      firewallStrictMode: state.firewallStrictMode,
      xssGuardActive: state.xssGuardActive,
      rateLimitRpm: state.rateLimitRpm,
      incidents: state.incidents,
      blockedIps: state.blockedIps,
    },
    null,
    2
  );
}

export function exportSecuritySocReportCsv(incidents: SecurityIncidentItem[]): string {
  const header = ['Kod', 'Növ', 'Səviyyə', 'Başlıq', 'IP Ünvan', 'Status', 'Tarix'];
  const rows = incidents.map((i) =>
    [
      `"${i.code}"`,
      `"${SECURITY_THREAT_LABELS[i.type]}"`,
      `"${SECURITY_SEVERITY_LABELS[i.severity]}"`,
      `"${i.title.replace(/"/g, '""')}"`,
      `"${i.sourceIp}"`,
      `"${i.status}"`,
      `"${i.detectedAtIso}"`,
    ].join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
