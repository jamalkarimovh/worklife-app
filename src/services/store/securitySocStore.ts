import {
  readAuditEvents,
  recordAuditEvent,
  repairAuditChain,
  verifyAuditChain,
} from '../../core/auditLedger.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import type { ConnectedDeviceInfo } from '../liveTelemetry.ts';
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

export type AgentSensitivity = 'balanced' | 'strict' | 'paranoid';

export interface AgentDefenseAction {
  id: string;
  code: string;
  trigger: string;
  decision: string;
  actionTaken: string;
  severity: SecuritySeverity;
  autoExecuted: boolean;
  atIso: string;
}

export interface AgentScanFinding {
  id: string;
  severity: SecuritySeverity;
  title: string;
  detail: string;
  mitigated: boolean;
}

export interface DetectiveGeoIntel {
  country: string;
  city: string;
  isp: string;
  org: string;
  asn: string;
  timezone: string;
  lat?: number;
  lng?: number;
  source: 'ipwho_live' | 'device_telemetry' | 'local_heuristic';
}

export interface DetectiveAttackerDossier {
  id: string;
  dossierCode: string;
  targetQuery: string;
  resolvedIp: string;
  ipClass: 'public_ipv4' | 'private_lan' | 'loopback' | 'ipv6' | 'unknown';
  subnetCidr: string;
  geo: DetectiveGeoIntel;
  deviceFingerprint: {
    platform: string;
    userAgentShort: string;
    connectedViaSse: boolean;
    lastSeenAtIso: string;
  } | null;
  linkedUser: {
    uid: string;
    displayName: string;
    userIdCode?: string;
    accountStatus: string;
    activePortal: string;
    sanctionsCount: number;
  } | null;
  correlatedAuditCount: number;
  correlatedIncidentsCount: number;
  blockedCurrently: boolean;
  riskScore: number;
  threatLevel: SecuritySeverity;
  attackVectors: string[];
  mitreTactics: string[];
  timeline: Array<{ tsIso: string; source: string; summary: string }>;
  recommendations: string[];
  createdAtIso: string;
  createdBy: string;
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
  agentAutoProtect: boolean;
  agentSensitivity: AgentSensitivity;
  agentLastScanIso?: string;
  agentActions: AgentDefenseAction[];
  detectiveDossiers: DetectiveAttackerDossier[];
}

const DEFAULT_SOC_STATE: SecuritySocState = {
  lockdownEnabled: false,
  firewallStrictMode: true,
  xssGuardActive: true,
  rateLimitRpm: 120,
  incidents: [],
  blockedIps: [],
  agentAutoProtect: true,
  agentSensitivity: 'strict',
  agentActions: [],
  detectiveDossiers: [],
};

export function loadSecuritySocState(): SecuritySocState {
  const raw = storageGet<Partial<SecuritySocState> | null>(SECURITY_SOC_STATE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SOC_STATE,
      incidents: [],
      blockedIps: [],
      agentActions: [],
      detectiveDossiers: [],
    };
  }
  const sens: AgentSensitivity =
    raw.agentSensitivity === 'balanced' ||
    raw.agentSensitivity === 'strict' ||
    raw.agentSensitivity === 'paranoid'
      ? raw.agentSensitivity
      : 'strict';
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
    agentAutoProtect: raw.agentAutoProtect !== false,
    agentSensitivity: sens,
    agentLastScanIso: typeof raw.agentLastScanIso === 'string' ? raw.agentLastScanIso : undefined,
    agentActions: Array.isArray(raw.agentActions) ? raw.agentActions : [],
    detectiveDossiers: Array.isArray(raw.detectiveDossiers) ? raw.detectiveDossiers : [],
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

// =========================================================================
// AI ENGINE 1: "AGENT" — Autonomous Defensive Protection Engine
// =========================================================================

export function updateAgentConfig(
  patch: Partial<Pick<SecuritySocState, 'agentAutoProtect' | 'agentSensitivity'>>,
  actorUid: string
): SecuritySocState {
  const state = loadSecuritySocState();
  const next: SecuritySocState = {
    ...state,
    agentAutoProtect:
      patch.agentAutoProtect !== undefined ? patch.agentAutoProtect : state.agentAutoProtect,
    agentSensitivity: patch.agentSensitivity ?? state.agentSensitivity,
  };
  saveSecuritySocState(next);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: 'ai_agent',
    summary: `AI AGENT tənzimləndi (Avto-Müdafiə: ${next.agentAutoProtect ? 'Aktiv' : 'Passiv'}, Həssaslıq: ${next.agentSensitivity})`,
  });
  return next;
}

function appendAgentAction(
  state: SecuritySocState,
  input: Omit<AgentDefenseAction, 'id' | 'code' | 'atIso'>
): SecuritySocState {
  const code = `AGT-${String(state.agentActions.length + 101).padStart(3, '0')}`;
  const entry: AgentDefenseAction = {
    ...input,
    id: `agt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    code,
    atIso: new Date().toISOString(),
  };
  return {
    ...state,
    agentActions: [entry, ...state.agentActions].slice(0, 80),
  };
}

export function runAgentDefenseScan(params: {
  actorUid: string;
  actorName: string;
  autoMitigate?: boolean;
  connectedDevices?: ConnectedDeviceInfo[];
  systemErrorsCount?: number;
}): {
  state: SecuritySocState;
  postureScore: number;
  findings: AgentScanFinding[];
  summary: string;
} {
  let state = loadSecuritySocState();
  const findings: AgentScanFinding[] = [];
  const shouldMitigate = Boolean(params.autoMitigate);
  const devices = params.connectedDevices ?? [];
  const auditEvents = readAuditEvents();
  const chainCheck = verifyAuditChain();

  // 1. Audit chain integrity
  if (!chainCheck.valid) {
    let repaired = false;
    if (shouldMitigate) {
      repairAuditChain(params.actorUid);
      repaired = true;
      state = appendAgentAction(state, {
        trigger: `Audit zənciri pozuntusu (#${chainCheck.brokenSequence ?? 0})`,
        decision: 'Kriptoqrafik bütövlüyün dərhal bərpası',
        actionTaken: 'SHA-256 audit zənciri avtomatik təmir edildi',
        severity: 'critical',
        autoExecuted: true,
      });
    }
    findings.push({
      id: 'f_audit_chain',
      severity: 'critical',
      title: 'SHA-256 Audit Zənciri Pozuntusu',
      detail: `Sıra #${chainCheck.brokenSequence ?? 0} üzrə hash uyğunsuzluğu aşkarlandı.`,
      mitigated: repaired,
    });
  }

  // 2. Firewall & XSS Guard posture
  if (!state.firewallStrictMode || !state.xssGuardActive) {
    let fixed = false;
    if (shouldMitigate) {
      state = {
        ...state,
        firewallStrictMode: true,
        xssGuardActive: true,
      };
      fixed = true;
      state = appendAgentAction(state, {
        trigger: 'Zəif müdafiə siyasəti (Firewall/XSS)',
        decision: 'Sərt müdafiə rejiminin məcburi aktivləşdirilməsi',
        actionTaken: 'Firewall Sərt Rejim və XSS Qoruması aktiv edildi',
        severity: 'high',
        autoExecuted: true,
      });
    }
    findings.push({
      id: 'f_policy_guard',
      severity: 'high',
      title: 'Müdafiə Qalxanı Tam Aktiv Deyil',
      detail: `Firewall Sərt: ${state.firewallStrictMode ? 'Aktiv' : 'Passiv'}, XSS Qoruması: ${state.xssGuardActive ? 'Aktiv' : 'Passiv'}.`,
      mitigated: fixed,
    });
  }

  // 3. Rate-limit threshold check based on sensitivity
  const recommendedRpm =
    state.agentSensitivity === 'paranoid'
      ? 60
      : state.agentSensitivity === 'strict'
        ? 120
        : 240;
  if (state.rateLimitRpm > recommendedRpm * 2) {
    let tightened = false;
    if (shouldMitigate) {
      state = { ...state, rateLimitRpm: recommendedRpm };
      tightened = true;
      state = appendAgentAction(state, {
        trigger: `Yüksək Rate-Limit (${state.rateLimitRpm} rpm)`,
        decision: `Həssaslıq səviyyəsinə (${state.agentSensitivity}) uyğunlaşdırma`,
        actionTaken: `Rate-Limit ${recommendedRpm} rpm həddinə endirildi`,
        severity: 'medium',
        autoExecuted: true,
      });
    }
    findings.push({
      id: 'f_rate_limit',
      severity: 'medium',
      title: 'Rate-Limit Limiti Çox Genişdir',
      detail: `Cari limit ${state.rateLimitRpm} rpm; tövsiyə edilən: ${recommendedRpm} rpm.`,
      mitigated: tightened,
    });
  }

  // 4. Open critical/high incidents -> auto-block IP & mitigate
  const openHighIncidents = state.incidents.filter(
    (i) => i.status === 'open' && (i.severity === 'critical' || i.severity === 'high')
  );
  if (openHighIncidents.length > 0) {
    saveSecuritySocState(state);
    let mitigatedCount = 0;
    for (const inc of openHighIncidents) {
      let fixed = false;
      if (shouldMitigate) {
        blockIpAddress(
          inc.sourceIp,
          `AI AGENT avtomatik bloku (${inc.code}: ${inc.title})`,
          params.actorUid,
          `AI AGENT (${params.actorName})`
        );
        updateSecurityIncidentStatus(
          inc.id,
          'mitigated',
          params.actorUid,
          `AI AGENT (${params.actorName})`
        );
        state = loadSecuritySocState();
        state = appendAgentAction(state, {
          trigger: `${inc.code} · ${inc.sourceIp}`,
          decision: `${SECURITY_SEVERITY_LABELS[inc.severity]} təhdidin avtomatik neytrallaşdırılması`,
          actionTaken: `IP (${inc.sourceIp}) bloklandı və insident "Zərərsizləşdirildi" edildi`,
          severity: inc.severity,
          autoExecuted: true,
        });
        saveSecuritySocState(state);
        fixed = true;
        mitigatedCount += 1;
      }
      findings.push({
        id: `f_inc_${inc.id}`,
        severity: inc.severity,
        title: `Açıq ${SECURITY_SEVERITY_LABELS[inc.severity]} Təhdid: ${inc.code}`,
        detail: `${inc.title} · Mənbə IP: ${inc.sourceIp}`,
        mitigated: fixed,
      });
    }
    if (shouldMitigate && mitigatedCount > 0) {
      state = loadSecuritySocState();
    }
  }

  // 5. Recent repeated critical audit signals
  const recentCriticals = auditEvents.slice(0, 40).filter((e) => e.severity === 'critical');
  if (recentCriticals.length >= 3) {
    findings.push({
      id: 'f_audit_burst',
      severity: 'medium',
      title: 'Audit Jurnalında Kritik Hadisə Artımı',
      detail: `Son 40 əməliyyatda ${recentCriticals.length} kritik qeyd müşahidə edildi.`,
      mitigated: shouldMitigate,
    });
  }

  // 6. Device IP duplication anomaly
  const ipCounts = new Map<string, number>();
  for (const d of devices) {
    if (!d.ip) continue;
    ipCounts.set(d.ip, (ipCounts.get(d.ip) ?? 0) + 1);
  }
  const crowdedIps = Array.from(ipCounts.entries()).filter(([, cnt]) => cnt >= 4);
  if (crowdedIps.length > 0) {
    findings.push({
      id: 'f_ip_burst',
      severity: 'high',
      title: 'Eyni IP-dən Çoxsaylı Qoşulma',
      detail: crowdedIps.map(([ip, cnt]) => `${ip} (${cnt} sessiya)`).join(', '),
      mitigated: false,
    });
  }

  if ((params.systemErrorsCount ?? 0) > 0) {
    findings.push({
      id: 'f_sys_err',
      severity: 'low',
      title: 'Açıq Sistem / Qaimə Xətaları',
      detail: `${params.systemErrorsCount} açıq xəta mövcuddur — Admin Xəta Diaqnostikası ilə yoxlayın.`,
      mitigated: false,
    });
  }

  const unmitigatedPenalty = findings.reduce((sum, f) => {
    if (f.mitigated) return sum;
    if (f.severity === 'critical') return sum + 28;
    if (f.severity === 'high') return sum + 16;
    if (f.severity === 'medium') return sum + 9;
    return sum + 4;
  }, 0);
  const postureScore = Math.max(5, Math.min(100, 100 - unmitigatedPenalty));

  const summary =
    findings.length === 0
      ? 'AI AGENT skanı tamamlandı: Heç bir aktiv kiber təhdid aşkarlanmadı. Sistem tam qorunur.'
      : shouldMitigate
        ? `AI AGENT ${findings.length} tapıntını analiz etdi və ${findings.filter((f) => f.mitigated).length} riski avtomatik zərərsizləşdirdi (Müdafiə balı: ${postureScore}/100).`
        : `AI AGENT ${findings.length} risk/tapıntı aşkarladı (Müdafiə balı: ${postureScore}/100).`;

  state = {
    ...state,
    agentLastScanIso: new Date().toISOString(),
  };
  if (!shouldMitigate || findings.length === 0) {
    state = appendAgentAction(state, {
      trigger: shouldMitigate ? 'Avtomatik müdafiə skanı (Təmiz)' : 'Manual təhlükəsizlik skanı',
      decision: 'Sistemin real-vaxt qiymətləndirilməsi',
      actionTaken: summary,
      severity: postureScore < 60 ? 'high' : postureScore < 85 ? 'medium' : 'low',
      autoExecuted: shouldMitigate,
    });
  }
  saveSecuritySocState(state);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    severity: postureScore < 60 ? 'warning' : 'info',
    actorUid: params.actorUid,
    targetId: 'ai_agent_scan',
    summary,
  });

  return { state, postureScore, findings, summary };
}

export function executeAgentCommand(
  commandText: string,
  params: {
    actorUid: string;
    actorName: string;
    connectedDevices?: ConnectedDeviceInfo[];
    systemErrorsCount?: number;
  }
): { reply: string; executedAction: string; state: SecuritySocState } {
  const q = commandText.trim().toLowerCase();
  if (q.includes('simulyasiya') || q.includes('test') || q.includes('hücum')) {
    const testIp = '198.51.100.77'; // RFC 5737 safe documentation IP
    const inc = createSecurityIncident(
      {
        type: 'brute_force',
        severity: 'critical',
        title: 'AI AGENT Sınaq Hücumu (Brute-Force Simulyasiyası)',
        details: 'Təhlükəsiz test simulyasiyası — AI AGENT-in avtomatik bloklama və neytrallaşdırma reaksiyası yoxlanılır.',
        sourceIp: testIp,
      },
      params.actorUid
    );
    const res = runAgentDefenseScan({ ...params, autoMitigate: true });
    return {
      executedAction: 'simulation_mitigated',
      state: res.state,
      reply: `Test hücumu (${inc.code} · ${testIp}) yaradıldı və AI AGENT dərhal IP-ni bloklayıb insidenti zərərsizləşdirdi! Yeni müdafiə balı: ${res.postureScore}/100.`,
    };
  }
  if (q.includes('zərərsiz') || q.includes('qoru') || q.includes('müdafiə') || q.includes('blokla')) {
    const res = runAgentDefenseScan({ ...params, autoMitigate: true });
    return {
      executedAction: 'auto_mitigate',
      state: res.state,
      reply: res.summary,
    };
  }
  if (q.includes('audit') || q.includes('zəncir')) {
    const rep = repairAuditChain(params.actorUid);
    const state = loadSecuritySocState();
    return {
      executedAction: 'audit_repair',
      state,
      reply: `SHA-256 audit zənciri yoxlanıldı və təmir edildi. Bərpa sayı: ${rep.repairedCount}, Bütövlük: ${rep.valid ? 'Tam ✓' : 'Yoxla'}.`,
    };
  }
  if (q.includes('kilid') || q.includes('lockdown')) {
    const curr = loadSecuritySocState();
    return {
      executedAction: 'lockdown_status',
      state: curr,
      reply: `Hazırda Fövqəladə Kilid: ${curr.lockdownEnabled ? 'AKTİVDİR' : 'Sönülüdür'}. Aktivləşdirmək və ya söndürmək üçün "Fövqəladə Kilid & Müdafiə" tabından təsdiqləyin.`,
    };
  }
  const scan = runAgentDefenseScan({ ...params, autoMitigate: false });
  return {
    executedAction: 'scan',
    state: scan.state,
    reply: scan.summary,
  };
}

// =========================================================================
// AI ENGINE 2: "DEDEKTİV" — Forensic Attacker Intelligence & Attribution
// =========================================================================

export function classifyIpAddress(ip: string): {
  ipClass: DetectiveAttackerDossier['ipClass'];
  subnetCidr: string;
  isPublic: boolean;
} {
  const clean = ip.trim();
  const ipv4Match = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((n) => n < 0 || n > 255)) {
      return { ipClass: 'unknown', subnetCidr: 'Naməlum', isPublic: false };
    }
    const [a, b, c] = octets;
    const subnetCidr = `${a}.${b}.${c}.0/24`;
    if (a === 127) return { ipClass: 'loopback', subnetCidr, isPublic: false };
    if (
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254)
    ) {
      return { ipClass: 'private_lan', subnetCidr, isPublic: false };
    }
    if (a === 192 && b === 0 && c === 2) return { ipClass: 'public_ipv4', subnetCidr, isPublic: false };
    if (a === 198 && b === 51 && c === 100) return { ipClass: 'public_ipv4', subnetCidr, isPublic: false };
    if (a === 203 && b === 0 && c === 113) return { ipClass: 'public_ipv4', subnetCidr, isPublic: false };
    return { ipClass: 'public_ipv4', subnetCidr, isPublic: true };
  }
  if (clean.includes(':')) {
    const prefix = clean.split(':').slice(0, 4).join(':');
    return { ipClass: 'ipv6', subnetCidr: `${prefix}::/64`, isPublic: !clean.startsWith('::1') && !clean.toLowerCase().startsWith('fe80') };
  }
  return { ipClass: 'unknown', subnetCidr: 'Naməlum', isPublic: false };
}

export async function fetchPublicIpOsint(ip: string): Promise<DetectiveGeoIntel | null> {
  const { isPublic } = classifyIpAddress(ip);
  if (!isPublic || typeof fetch !== 'function') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip.trim())}`, {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      success?: boolean;
      country?: string;
      city?: string;
      timezone?: { id?: string };
      connection?: { isp?: string; org?: string; asn?: number };
      latitude?: number;
      longitude?: number;
    };
    if (data.success === false) return null;
    return {
      country: data.country || 'Naməlum',
      city: data.city || 'Naməlum',
      isp: data.connection?.isp || 'Naməlum ISP',
      org: data.connection?.org || 'Naməlum Təşkilat',
      asn: data.connection?.asn ? `AS${data.connection.asn}` : '—',
      timezone: data.timezone?.id || 'UTC',
      lat: typeof data.latitude === 'number' ? data.latitude : undefined,
      lng: typeof data.longitude === 'number' ? data.longitude : undefined,
      source: 'ipwho_live',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const MITRE_BY_THREAT: Record<SecurityThreatType, string> = {
  brute_force: 'TA0006 — Credential Access (T1110 Brute Force)',
  rate_limit: 'TA0040 — Impact (T1498 Network DoS / Rate Abuse)',
  xss_attempt: 'TA0001 — Initial Access (T1189 Script Injection)',
  suspicious_ip: 'TA0011 — Command & Control (Anomalous Network Origin)',
  unauthorized_access: 'TA0004 — Privilege Escalation / Unauthorized Access',
  audit_tamper: 'TA0005 — Defense Evasion (T1070 Indicator Removal)',
  ddos_spike: 'TA0040 — Impact (T1499 Endpoint DoS)',
  policy_violation: 'TA0009 — Collection / Policy Violation',
};

export function investigateWithDetectiveAi(params: {
  query: string;
  actorUid: string;
  actorName: string;
  connectedDevices?: ConnectedDeviceInfo[];
  users?: Array<{
    uid: string;
    displayName: string;
    userIdCode?: string;
    accountStatus: string;
    activePortal: string;
  }>;
  sanctions?: Array<{
    targetUid: string;
    active: boolean;
    reason: string;
    createdAtIso: string;
  }>;
  liveGeoOverride?: DetectiveGeoIntel | null;
}): DetectiveAttackerDossier {
  const cleanQuery = sanitizeText(params.query, 100);
  const qLower = cleanQuery.toLowerCase();
  const state = loadSecuritySocState();
  const devices = params.connectedDevices ?? [];
  const users = params.users ?? [];
  const sanctions = params.sanctions ?? [];
  const audits = readAuditEvents();

  // Correlate incidents
  const matchedIncidents = state.incidents.filter(
    (inc) =>
      inc.sourceIp.toLowerCase().includes(qLower) ||
      inc.code.toLowerCase() === qLower ||
      inc.title.toLowerCase().includes(qLower) ||
      (inc.targetActor && inc.targetActor.toLowerCase().includes(qLower))
  );

  // Determine resolved IP
  const queryLooksLikeIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(cleanQuery) || cleanQuery.includes(':');
  const resolvedIp = queryLooksLikeIp
    ? cleanQuery
    : matchedIncidents[0]?.sourceIp ||
      devices.find(
        (d) =>
          d.ip.toLowerCase().includes(qLower) ||
          d.userAgentShort.toLowerCase().includes(qLower) ||
          d.clientId.toLowerCase().includes(qLower)
      )?.ip ||
      '0.0.0.0';

  const ipMeta = classifyIpAddress(resolvedIp);

  // Match connected device fingerprint
  const matchedDevice =
    devices.find((d) => d.ip === resolvedIp || d.clientId.toLowerCase() === qLower) ?? null;

  // Match user directory
  const matchedUserRaw =
    users.find(
      (u) =>
        u.uid.toLowerCase() === qLower ||
        (u.userIdCode && u.userIdCode.toLowerCase() === qLower) ||
        u.displayName.toLowerCase().includes(qLower)
    ) ?? null;

  const userSanctions = matchedUserRaw
    ? sanctions.filter((s) => s.targetUid === matchedUserRaw.uid)
    : [];

  // Match audit timeline events
  const matchedAudits = audits.filter(
    (ev) =>
      (ev.summary || '').toLowerCase().includes(qLower) ||
      (ev.targetId || '').toLowerCase().includes(qLower) ||
      (ev.actorUid || '').toLowerCase().includes(qLower) ||
      (resolvedIp !== '0.0.0.0' && (ev.summary || '').includes(resolvedIp))
  );

  // Geo resolution priority: live OSINT > device telemetry > local heuristic
  const geo: DetectiveGeoIntel = params.liveGeoOverride
    ? params.liveGeoOverride
    : matchedDevice
      ? {
          country: 'Azərbaycan',
          city: matchedDevice.cityLabel || 'Bakı',
          isp: 'Cihaz Telemetriya Şəbəkəsi',
          org: matchedDevice.geoSource === 'gps' ? 'Dəqiq GPS Mövqe' : 'IP Təxmini Mövqe',
          asn: '—',
          timezone: 'Asia/Baku',
          lat: matchedDevice.lat,
          lng: matchedDevice.lng,
          source: 'device_telemetry',
        }
      : {
          country:
            ipMeta.ipClass === 'private_lan' || ipMeta.ipClass === 'loopback'
              ? 'Daxili Şəbəkə (LAN)'
              : 'Naməlum (OSINT/Oflayn)',
          city:
            ipMeta.ipClass === 'loopback'
              ? 'Localhost'
              : ipMeta.ipClass === 'private_lan'
                ? 'Yerli Subnet'
                : 'Xarici / Təsdiqlənməyib',
          isp:
            resolvedIp.startsWith('198.51.100.') ||
            resolvedIp.startsWith('203.0.113.') ||
            resolvedIp.startsWith('192.0.2.')
              ? 'TEST-NET / Sınaq Şəbəkəsi'
              : 'İctimai ISP (Canlı OSINT yoxla)',
          org: ipMeta.subnetCidr,
          asn: '—',
          timezone: 'Asia/Baku',
          source: 'local_heuristic',
        };

  const blockedCurrently = state.blockedIps.some((b) => b.active && b.ip === resolvedIp);

  // Compute attack vectors & MITRE tactics
  const vectorSet = new Set<string>();
  const mitreSet = new Set<string>();
  for (const inc of matchedIncidents) {
    vectorSet.add(SECURITY_THREAT_LABELS[inc.type]);
    mitreSet.add(MITRE_BY_THREAT[inc.type]);
  }
  if (matchedAudits.some((a) => a.severity === 'critical')) {
    vectorSet.add('Kritik Audit Aktivliyi');
    mitreSet.add('TA0005 — Defense Evasion / Anomalous Activity');
  }
  if (userSanctions.length > 0) {
    vectorSet.add('Əvvəlki Sanksiya Tarixçəsi');
  }
  if (vectorSet.size === 0) {
    vectorSet.add('Kəşfiyyat / Məlumat Toplama Yoxlaması');
    mitreSet.add('TA0043 — Reconnaissance (T1595 Active Scanning)');
  }

  // Deterministic risk score 0-100
  let riskScore = 15;
  riskScore += matchedIncidents.reduce((sum, i) => {
    if (i.severity === 'critical') return sum + 35;
    if (i.severity === 'high') return sum + 25;
    if (i.severity === 'medium') return sum + 14;
    return sum + 6;
  }, 0);
  riskScore += Math.min(20, userSanctions.filter((s) => s.active).length * 15);
  riskScore += Math.min(15, matchedAudits.filter((a) => a.severity === 'critical').length * 5);
  if (blockedCurrently) riskScore += 10;
  riskScore = Math.max(5, Math.min(100, riskScore));

  const threatLevel: SecuritySeverity =
    riskScore >= 80
      ? 'critical'
      : riskScore >= 55
        ? 'high'
        : riskScore >= 30
          ? 'medium'
          : 'low';

  const timeline: Array<{ tsIso: string; source: string; summary: string }> = [
    ...matchedIncidents.map((i) => ({
      tsIso: i.detectedAtIso,
      source: `SOC ${i.code}`,
      summary: `${SECURITY_THREAT_LABELS[i.type]} (${SECURITY_SEVERITY_LABELS[i.severity]}) — ${i.title}`,
    })),
    ...userSanctions.map((s) => ({
      tsIso: s.createdAtIso,
      source: 'Sanksiya',
      summary: `${s.active ? 'Aktiv' : 'Bağlı'}: ${s.reason}`,
    })),
    ...matchedAudits.slice(0, 10).map((a) => ({
      tsIso: a.timestampIso,
      source: `Audit #${a.sequence}`,
      summary: a.summary,
    })),
  ]
    .sort((a, b) => b.tsIso.localeCompare(a.tsIso))
    .slice(0, 15);

  const recommendations: string[] = [];
  if (!blockedCurrently && resolvedIp !== '0.0.0.0' && riskScore >= 50) {
    recommendations.push(`Mənbə IP-ni (${resolvedIp}) dərhal blok siyahısına əlavə edin.`);
  }
  if (matchedUserRaw && riskScore >= 55) {
    recommendations.push(`Əlaqəli hesaba (${matchedUserRaw.displayName}) 24 saatlıq blok / yoxlama tətbiq edin.`);
  }
  if (matchedIncidents.some((i) => i.status === 'open')) {
    recommendations.push('AI AGENT ilə avtomatik zərərsizləşdirmə skanını işə salın.');
  }
  recommendations.push('Dosyeni Arxivə və Direktor/Hüquq şöbəsinə (Mübadilə) yönləndirin.');
  if (ipMeta.isPublic && geo.source !== 'ipwho_live') {
    recommendations.push('Canlı IP Geo/ISP (OSINT) sorğusu ilə xarici ISP və ASN məlumatlarını dəqiqləşdirin.');
  }

  const dossierCode = `DET-${new Date().getFullYear()}-${String(state.detectiveDossiers.length + 101).padStart(3, '0')}`;
  const dossier: DetectiveAttackerDossier = {
    id: `det_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dossierCode,
    targetQuery: cleanQuery || resolvedIp,
    resolvedIp,
    ipClass: ipMeta.ipClass,
    subnetCidr: ipMeta.subnetCidr,
    geo,
    deviceFingerprint: matchedDevice
      ? {
          platform: matchedDevice.platform,
          userAgentShort: matchedDevice.userAgentShort,
          connectedViaSse: matchedDevice.connectedViaSse,
          lastSeenAtIso: matchedDevice.lastSeenAtIso,
        }
      : null,
    linkedUser: matchedUserRaw
      ? {
          uid: matchedUserRaw.uid,
          displayName: matchedUserRaw.displayName,
          userIdCode: matchedUserRaw.userIdCode,
          accountStatus: matchedUserRaw.accountStatus,
          activePortal: matchedUserRaw.activePortal,
          sanctionsCount: userSanctions.length,
        }
      : null,
    correlatedAuditCount: matchedAudits.length,
    correlatedIncidentsCount: matchedIncidents.length,
    blockedCurrently,
    riskScore,
    threatLevel,
    attackVectors: Array.from(vectorSet),
    mitreTactics: Array.from(mitreSet),
    timeline,
    recommendations,
    createdAtIso: new Date().toISOString(),
    createdBy: sanitizeText(params.actorName, 80),
  };

  saveSecuritySocState({
    ...state,
    detectiveDossiers: [dossier, ...state.detectiveDossiers].slice(0, 50),
  });

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    severity: riskScore >= 75 ? 'warning' : 'info',
    actorUid: params.actorUid,
    targetId: dossierCode,
    summary: `AI DEDEKTİV dosyası yaradıldı (${dossierCode}): ${dossier.targetQuery} · IP: ${dossier.resolvedIp} · Risk: ${dossier.riskScore}/100`,
  });

  return dossier;
}

export function exportDetectiveDossierJson(dossier: DetectiveAttackerDossier): string {
  return JSON.stringify(
    {
      exportedAtIso: new Date().toISOString(),
      engine: 'WorkLife AI DEDEKTİV',
      dossier,
    },
    null,
    2
  );
}

export function exportDetectiveDossierCsv(dossiers: DetectiveAttackerDossier[]): string {
  const header = ['Kod', 'Hədəf', 'IP', 'Subnet', 'Ölkə', 'Şəhər', 'ISP', 'Risk', 'Səviyyə', 'İnsident Sayı', 'Tarix'];
  const rows = dossiers.map((d) =>
    [
      `"${d.dossierCode}"`,
      `"${d.targetQuery.replace(/"/g, '""')}"`,
      `"${d.resolvedIp}"`,
      `"${d.subnetCidr}"`,
      `"${d.geo.country.replace(/"/g, '""')}"`,
      `"${d.geo.city.replace(/"/g, '""')}"`,
      `"${d.geo.isp.replace(/"/g, '""')}"`,
      String(d.riskScore),
      `"${SECURITY_SEVERITY_LABELS[d.threatLevel]}"`,
      String(d.correlatedIncidentsCount),
      `"${d.createdAtIso}"`,
    ].join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
