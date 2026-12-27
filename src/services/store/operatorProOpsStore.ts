import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import type { Coordinates, LanguageCode, PortalId } from '../../core/countryConfig.ts';
import { estimateRoadDistanceKm } from '../mobilityService.ts';
import { sendExecutiveLetter } from './adminStore.ts';
import { loadCourierCallouts } from './courierStore.ts';
import { COURIER_CALLOUTS_KEY, notifyStateChange } from './eventBus.ts';
import { approveWorkerForJob, loadJobs, reopenJobToMap, reserveJobByWorker } from './jobsStore.ts';
import type {
  OperatorDailyTask,
  OperatorEscalationItem,
  OperatorSipCall,
  OperatorSupportTicket,
  OperatorTicketRole,
} from './operatorDeskStore.ts';
import type {
  CourierCallout,
  CourierVehicleType,
  JobListing,
  MarketStoreItem,
  MaterialOrder,
} from './types.ts';

export const OPERATOR_HANDOVERS_KEY = 'worklife_operator_handovers_v1';
export const OPERATOR_TEAM_CHAT_KEY = 'worklife_operator_team_chat_v1';
export const OPERATOR_SOS_KEY = 'worklife_operator_sos_v1';
export const OPERATOR_BROADCASTS_KEY = 'worklife_operator_broadcasts_v1';
export const OPERATOR_CALLBACKS_KEY = 'worklife_operator_callbacks_v1';

// =========================================================================
// 1. SHIFT HANDOVER JOURNAL
// =========================================================================

export interface ShiftHandoverEntry {
  id: string;
  fromOperator: string;
  toShiftLabel: string;
  notes: string;
  openTicketRefs: string[];
  openUrgentCount: number;
  createdAtIso: string;
  acknowledgedBy?: string;
  acknowledgedAtIso?: string;
}

export function loadShiftHandovers(): ShiftHandoverEntry[] {
  const raw = storageGet<unknown>(OPERATOR_HANDOVERS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is ShiftHandoverEntry =>
    Boolean(item && typeof item === 'object' && typeof (item as ShiftHandoverEntry).id === 'string')
  );
}

export function createShiftHandover(params: {
  fromOperator: string;
  toShiftLabel: string;
  notes: string;
  openTicketRefs: string[];
  openUrgentCount: number;
  actorUid: string;
}): ShiftHandoverEntry | null {
  const cleanNotes = sanitizeText(params.notes, 400);
  if (!cleanNotes) return null;
  const entry: ShiftHandoverEntry = {
    id: `hnd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    fromOperator: sanitizeText(params.fromOperator, 80) || 'Operator & Dispetçer',
    toShiftLabel: sanitizeText(params.toShiftLabel, 60) || 'Növbəti növbə',
    notes: cleanNotes,
    openTicketRefs: params.openTicketRefs.slice(0, 12),
    openUrgentCount: Math.max(0, params.openUrgentCount),
    createdAtIso: new Date().toISOString(),
  };
  storageSet(OPERATOR_HANDOVERS_KEY, [entry, ...loadShiftHandovers()].slice(0, 60));
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: entry.id,
    summary: `Növbə təhvil-təslimi yaradıldı → ${entry.toShiftLabel}`,
  });
  return entry;
}

export function acknowledgeShiftHandover(
  id: string,
  acknowledgedBy: string,
  actorUid: string
): ShiftHandoverEntry[] {
  const nowIso = new Date().toISOString();
  const cleanBy = sanitizeText(acknowledgedBy, 80) || 'Operator & Dispetçer';
  const next = loadShiftHandovers().map((h) =>
    h.id === id ? { ...h, acknowledgedBy: cleanBy, acknowledgedAtIso: nowIso } : h
  );
  storageSet(OPERATOR_HANDOVERS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: id,
    summary: `Növbə təhvil-təslimi qəbul edildi: ${cleanBy}`,
  });
  return next;
}

// =========================================================================
// 2. CALLBACK REMINDERS
// =========================================================================

export interface OperatorCallbackReminder {
  id: string;
  peerName: string;
  maskedPhone: string;
  ticketId?: string;
  note?: string;
  dueAtIso: string;
  status: 'pending' | 'done';
  createdAtIso: string;
}

export function loadOperatorCallbacks(): OperatorCallbackReminder[] {
  const raw = storageGet<unknown>(OPERATOR_CALLBACKS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is OperatorCallbackReminder =>
    Boolean(
      item && typeof item === 'object' && typeof (item as OperatorCallbackReminder).id === 'string'
    )
  );
}

export function scheduleOperatorCallback(params: {
  peerName: string;
  maskedPhone: string;
  ticketId?: string;
  delayMinutes: number;
  note?: string;
  actorUid: string;
}): OperatorCallbackReminder {
  const mins = Math.max(1, Math.min(1440, Math.round(params.delayMinutes || 10)));
  const nowMs = Date.now();
  const reminder: OperatorCallbackReminder = {
    id: `cb_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    peerName: sanitizeText(params.peerName, 80) || 'İstifadəçi',
    maskedPhone: sanitizeText(params.maskedPhone, 32) || '+994 XX XXX XX XX',
    ticketId: params.ticketId,
    note: params.note ? sanitizeText(params.note, 200) : undefined,
    dueAtIso: new Date(nowMs + mins * 60_000).toISOString(),
    status: 'pending',
    createdAtIso: new Date(nowMs).toISOString(),
  };
  storageSet(OPERATOR_CALLBACKS_KEY, [reminder, ...loadOperatorCallbacks()].slice(0, 80));
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: reminder.id,
    summary: `Geri zəng planlaşdırıldı (${mins} dəq): ${reminder.peerName}`,
  });
  return reminder;
}

export function completeOperatorCallback(
  id: string,
  actorUid: string
): OperatorCallbackReminder[] {
  const next = loadOperatorCallbacks().map((c) =>
    c.id === id ? { ...c, status: 'done' as const } : c
  );
  storageSet(OPERATOR_CALLBACKS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: id,
    summary: `Geri zəng tamamlandı (${id})`,
  });
  return next;
}

// =========================================================================
// 3. OPERATOR TEAM INTERNAL CHAT
// =========================================================================

export type TeamChatChannel = 'shift' | 'dispatch' | 'leaders';

export interface OperatorTeamMessage {
  id: string;
  senderName: string;
  senderRole: string;
  channel: TeamChatChannel;
  text: string;
  timeLabel: string;
  createdAtIso: string;
}

export function loadOperatorTeamChat(): OperatorTeamMessage[] {
  const raw = storageGet<unknown>(OPERATOR_TEAM_CHAT_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is OperatorTeamMessage =>
    Boolean(
      item && typeof item === 'object' && typeof (item as OperatorTeamMessage).id === 'string'
    )
  );
}

export function sendOperatorTeamMessage(params: {
  senderName: string;
  senderRole: string;
  channel: TeamChatChannel;
  text: string;
  actorUid: string;
}): OperatorTeamMessage | null {
  const cleanText = sanitizeText(params.text, 360);
  if (!cleanText) return null;
  const now = new Date();
  let timeLabel = now.toISOString().slice(11, 16);
  try {
    timeLabel = now.toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
  } catch {
    // Keep ISO slice fallback
  }
  const msg: OperatorTeamMessage = {
    id: `tcht_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    senderName: sanitizeText(params.senderName, 80) || 'Operator & Dispetçer',
    senderRole: sanitizeText(params.senderRole, 48) || 'Operator',
    channel: params.channel,
    text: cleanText,
    timeLabel,
    createdAtIso: now.toISOString(),
  };
  storageSet(OPERATOR_TEAM_CHAT_KEY, [...loadOperatorTeamChat(), msg].slice(-120));
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: msg.id,
    summary: `Daxili komanda mesajı (${params.channel})`,
  });
  return msg;
}

// =========================================================================
// 4. SOS / EMERGENCY SAFETY MONITOR
// =========================================================================

export interface OperatorSosAlert {
  id: string;
  senderName: string;
  senderRole: OperatorTicketRole;
  phone: string;
  city: string;
  coords: Coordinates;
  reason: string;
  status: 'active' | 'responding' | 'resolved';
  responderName?: string;
  createdAtIso: string;
  resolvedAtIso?: string;
}

export function loadOperatorSosAlerts(): OperatorSosAlert[] {
  const raw = storageGet<unknown>(OPERATOR_SOS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is OperatorSosAlert =>
    Boolean(item && typeof item === 'object' && typeof (item as OperatorSosAlert).id === 'string')
  );
}

export function triggerOperatorSosAlert(params: {
  senderName: string;
  senderRole: OperatorTicketRole;
  phone?: string;
  city?: string;
  coords?: Coordinates;
  reason: string;
  actorUid: string;
}): OperatorSosAlert {
  const alert: OperatorSosAlert = {
    id: `sos_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    senderName: sanitizeText(params.senderName, 80) || 'Naməlum İstifadəçi',
    senderRole: params.senderRole,
    phone: sanitizeText(params.phone || '+994 XX XXX XX XX', 32),
    city: sanitizeText(params.city || 'Bakı', 60),
    coords: params.coords ?? { lat: 40.4093, lng: 49.8671 },
    reason: sanitizeText(params.reason, 240) || 'Təcili yardım siqnalı',
    status: 'active',
    createdAtIso: new Date().toISOString(),
  };
  storageSet(OPERATOR_SOS_KEY, [alert, ...loadOperatorSosAlerts()].slice(0, 60));
  notifyStateChange();
  sendExecutiveLetter({
    title: `SOS SİQNALI: ${alert.city} — ${alert.senderName}`,
    body: `${alert.reason}\nKoordinat: ${alert.coords.lat.toFixed(5)}, ${alert.coords.lng.toFixed(5)}`,
    kind: 'warning',
    targetScope: 'all',
    senderName: 'SOS Monitoru',
    senderRole: 'admin',
    actorUid: params.actorUid,
  });
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: alert.id,
    summary: `SOS siqnalı qeydə alındı: ${alert.senderName} (${alert.city})`,
  });
  return alert;
}

export function updateOperatorSosStatus(
  id: string,
  status: OperatorSosAlert['status'],
  responderName: string,
  actorUid: string
): OperatorSosAlert[] {
  const nowIso = new Date().toISOString();
  const next = loadOperatorSosAlerts().map((a) =>
    a.id === id
      ? {
          ...a,
          status,
          responderName: sanitizeText(responderName, 80) || a.responderName,
          resolvedAtIso: status === 'resolved' ? nowIso : a.resolvedAtIso,
        }
      : a
  );
  storageSet(OPERATOR_SOS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: id,
    summary: `SOS statusu dəyişdi → ${status} (${responderName})`,
  });
  return next;
}

// =========================================================================
// 5. 40-REGION OPERATIONAL BROADCASTS
// =========================================================================

export interface RegionalBroadcastRecord {
  id: string;
  regionId: string;
  regionNameAz: string;
  targetPortals: PortalId[];
  severity: 'info' | 'warning' | 'urgent';
  message: string;
  senderName: string;
  createdAtIso: string;
}

export function loadRegionalBroadcasts(): RegionalBroadcastRecord[] {
  const raw = storageGet<unknown>(OPERATOR_BROADCASTS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is RegionalBroadcastRecord =>
    Boolean(
      item && typeof item === 'object' && typeof (item as RegionalBroadcastRecord).id === 'string'
    )
  );
}

export function sendRegionalBroadcast(params: {
  regionId: string;
  regionNameAz: string;
  targetPortals: PortalId[];
  severity: 'info' | 'warning' | 'urgent';
  message: string;
  senderName: string;
  actorUid: string;
}): RegionalBroadcastRecord | null {
  const cleanMsg = sanitizeText(params.message, 320);
  if (!cleanMsg) return null;
  const portals: PortalId[] =
    params.targetPortals.length > 0 ? params.targetPortals : ['worker', 'delivery'];
  const rec: RegionalBroadcastRecord = {
    id: `brd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    regionId: sanitizeText(params.regionId, 40) || 'baku',
    regionNameAz: sanitizeText(params.regionNameAz, 60) || 'Bakı',
    targetPortals: portals,
    severity: params.severity,
    message: cleanMsg,
    senderName: sanitizeText(params.senderName, 80) || 'Operator & Dispetçer',
    createdAtIso: new Date().toISOString(),
  };
  storageSet(OPERATOR_BROADCASTS_KEY, [rec, ...loadRegionalBroadcasts()].slice(0, 60));
  notifyStateChange();
  sendExecutiveLetter({
    title: `Regional Xəbərdarlıq (${rec.regionNameAz})`,
    body: `${rec.message}\nHədəf portallar: ${portals.join(', ')}`,
    kind: params.severity === 'urgent' ? 'warning' : 'letter',
    targetScope: 'all',
    senderName: rec.senderName,
    senderRole: 'admin',
    actorUid: params.actorUid,
  });
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: rec.id,
    summary: `Regional bildiriş göndərildi (${rec.regionNameAz}): ${cleanMsg.slice(0, 60)}`,
  });
  return rec;
}

// =========================================================================
// 6. QR / PIN DELIVERY SUPPORT ASSIST + EMERGENCY SWAP + VEHICLE UPGRADE
// =========================================================================

export function requestPinQrOperatorAssist(params: {
  targetType: 'job_pin' | 'courier_qr';
  targetId: string;
  targetLabel: string;
  reason: string;
  operatorName: string;
  actorUid: string;
}): { ok: boolean; referenceCode: string; summary: string } {
  const cleanReason = sanitizeText(params.reason, 220) || 'Təhvil kodu təsdiqləmə dəstəyi';
  const ref = `PQ-${Date.now().toString(36).toUpperCase().slice(-5)}`;
  const kindLabel = params.targetType === 'job_pin' ? 'İş PIN kodu' : 'Kuryer QR kodu';
  const summary = `${kindLabel} dəstəyi (${params.targetLabel}): ${cleanReason} [${ref}]`;
  sendExecutiveLetter({
    title: `${kindLabel} Təhvil Dəstəyi (${ref})`,
    body: `${summary}\nOperator: ${params.operatorName}`,
    kind: 'letter',
    targetScope: 'all',
    senderName: params.operatorName,
    senderRole: 'admin',
    actorUid: params.actorUid,
  });
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.targetId,
    summary,
  });
  return { ok: true, referenceCode: ref, summary };
}

export function emergencySwapJobWorker(params: {
  jobId: string;
  newWorkerId: string;
  newWorkerName: string;
  reason?: string;
  actorUid: string;
}): boolean {
  if (!params.jobId || !params.newWorkerId) return false;
  const targetJob = loadJobs().find((j) => j.id === params.jobId);
  if (!targetJob) return false;
  // Preserve exact job.id & job.jobNumber while swapping worker cleanly
  reopenJobToMap(params.jobId, params.actorUid);
  reserveJobByWorker(params.jobId, {
    workerId: params.newWorkerId,
    workerName: params.newWorkerName,
    professionId: targetJob.professionId,
    rating: 4.9,
    completedJobs: 12,
    verified: true,
    etaMinutes: 15,
    maskedProxy: `WL-OP-${params.newWorkerId.slice(-4).toUpperCase()}`,
  });
  approveWorkerForJob(params.jobId, params.newWorkerId, params.actorUid);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.jobId,
    summary: `Təcili yedək usta əvəzləməsi: ${params.newWorkerName}${
      params.reason ? ` (${sanitizeText(params.reason, 120)})` : ''
    }`,
  });
  return true;
}

export function upgradeCourierCalloutVehicle(params: {
  calloutId: string;
  newVehicleType: CourierVehicleType;
  reason?: string;
  actorUid: string;
}): CourierCallout[] {
  const current = loadCourierCallouts();
  const target = current.find((c) => c.id === params.calloutId);
  if (!target) return current;
  const next = current.map((c) =>
    c.id === params.calloutId ? { ...c, vehicleType: params.newVehicleType } : c
  );
  storageSet(COURIER_CALLOUTS_KEY, next);
  notifyStateChange();
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.calloutId,
    summary: `Kuryer nəqliyyatı yeniləndi: ${target.vehicleType} → ${params.newVehicleType}${
      params.reason ? ` (${sanitizeText(params.reason, 100)})` : ''
    }`,
  });
  return next;
}

export function reportSuspiciousAccountToAdmin(params: {
  uid: string;
  displayName: string;
  reason: string;
  operatorName: string;
  actorUid: string;
}): void {
  sendExecutiveLetter({
    title: `Şübhəli Aktivlik Yoxlaması: ${params.displayName}`,
    body: `Hesab UID: ${params.uid}\nSəbəb: ${params.reason}\nGöndərən operator: ${params.operatorName}`,
    kind: 'warning',
    targetScope: 'all',
    senderName: params.operatorName,
    senderRole: 'admin',
    actorUid: params.actorUid,
  });
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.uid,
    summary: `Şübhəli hesab Admin yoxlamasına göndərildi: ${params.displayName} — ${params.reason}`,
  });
}

// =========================================================================
// 7. SOP PLAYBOOK (6 STRUCTURED WORKLIFE SCENARIOS)
// =========================================================================

export interface OperatorSopScenario {
  id: string;
  title: string;
  category: string;
  replyTemplate: string;
  steps: [string, string, string, string];
}

export const OPERATOR_SOP_PLAYBOOK: OperatorSopScenario[] = [
  {
    id: 'sop_worker_delay',
    title: 'Usta gecikir',
    category: 'Dispetçer',
    replyTemplate:
      'Salam, ustanın canlı marşrutunu yoxlayırıq. Gecikmə 15 dəqiqəni keçərsə dərhal yedək usta təyin edəcəyik.',
    steps: [
      'Canlı Xəritədə ustanın və işsahibinin koordinatlarını yoxlayın.',
      'SIP zənglə ustanı yığıb real ETA dəqiqəsini dəqiqləşdirin.',
      'Daxili qeyd əlavə edib işsahibinə yenilənmiş vaxtı yazın.',
      'Usta cavab vermirsə və ya 20+ dəq gecikirsə, “Yedək Usta Əvəzləmə” edin.',
    ],
  },
  {
    id: 'sop_wrong_material',
    title: 'Yanlış material gəlib',
    category: 'Market',
    replyTemplate:
      'Bağışlayın, yanlış material qeydə alındı. Foto sübutu yoxlayıb marketlə əvəzləməni dərhal təşkil edirik.',
    steps: [
      'İstifadəçidən və ya ustadan foto sübut əlavə etməsini istəyin.',
      'Biletə #material etiketi əlavə edib sifariş ID-sini müqayisə edin.',
      'Marketlə əlaqə saxlayıb düzgün malın hazır olmasını təsdiqləyin.',
      'Kuryer üçün əvəzləmə marşrutunu və ya mübahisə qərarını qeyd edin.',
    ],
  },
  {
    id: 'sop_wrong_address',
    title: 'Ünvan səhvdir',
    category: 'Ünvan',
    replyTemplate:
      'Ünvan dəqiqləşdirilir. Zəhmət olmasa yaxınlıqdakı metro/obyekt adını və ya dəqiq girişi yazın.',
    steps: [
      'Biletə #ünvan etiketi vurun və işsahibinə geri zəng edin.',
      'Dəqiq bina, blok və mərtəbəni Daxili Qeyd kimi saxlayın.',
      'Usta və kuryeri yeni koordinat barədə xəritədən məlumatlandırın.',
      'Məsafə ciddi dəyişirsə Növbə Rəhbərinə eskalasiya edin.',
    ],
  },
  {
    id: 'sop_pin_qr_issue',
    title: 'Təhvil PIN / QR işləmir',
    category: 'Təhlükəsizlik',
    replyTemplate:
      'Təhvil kodu problemi yoxlanılır. Zəhmət olmasa şəbəkəni yeniləyin, dəstək sorğusu artıq açılıb.',
    steps: [
      'Sifarişin aktiv mərhələdə olduğunu və internet bağlantısını yoxlayın.',
      'Tərəflərdən tətbiqi yeniləyib kodu təkrar daxil etməsini istəyin.',
      'Problem qalırsa “QR / PIN Dəstək” sorğusu yaradıb Audit Jurnalına salın.',
      'Təhvil fotosunu biletə əlavə edib Növbə Rəhbərinə bildirin.',
    ],
  },
  {
    id: 'sop_courier_cancel',
    title: 'Kuryer ləğv etdi',
    category: 'Logistika',
    replyTemplate:
      'Kuryer dəyişikliyi qeydə alındı. Bağlamanız üçün ən yaxın uyğun nəqliyyatlı yeni kuryer yönəldilir.',
    steps: [
      'Materialın çəki/həcminə görə düzgün nəqliyyatı (Pikap/Yük) yoxlayın.',
      'Market yüklülüyünü və bağlamanın hazır statusunu təsdiqləyin.',
      'Yeni kuryer çağırışı yönləndirib eyni sifariş ID-ni qoruyun.',
      'Müştəriyə yenilənmiş çatdırılma vaxtını bildirin.',
    ],
  },
  {
    id: 'sop_review_dispute',
    title: 'Ədalətsiz rəy / mübahisə',
    category: 'Keyfiyyət',
    replyTemplate:
      'Rəy şikayətiniz araşdırmaya qəbul edildi. Sifariş tarixçəsi və yazışma yoxlandıqdan sonra qərar bildiriləcək.',
    steps: [
      'Rəy Mübahisəsi Yoxlayıcısında sifariş və çat tarixçəsini açın.',
      'Tərəflərin gecikmə, foto sübut və QR/PIN təsdiqini müqayisə edin.',
      'Sübüt əsasında qısa obyektiv xülasə hazırlayın.',
      '1 kliklə rəhbərliyə təsdiqə göndərib bileti izləyin.',
    ],
  },
];

// =========================================================================
// 8. DETERMINISTIC ANALYZERS (SLA, BUSY MARKETS, VEHICLE MISMATCH, SPAM)
// =========================================================================

export interface SlaDelayItem {
  id: string;
  kind: 'job' | 'callout' | 'ticket';
  title: string;
  delayMinutes: number;
  severity: 'warning' | 'critical';
  targetLabel: string;
}

export function detectSlaDelays(params: {
  jobs: JobListing[];
  callouts: CourierCallout[];
  orders: MaterialOrder[];
  tickets: OperatorSupportTicket[];
}): SlaDelayItem[] {
  const nowMs = Date.now();
  const items: SlaDelayItem[] = [];

  for (const j of params.jobs) {
    if (j.status !== 'open' && j.status !== 'assigned') continue;
    const baseMs = Date.parse(j.createdAtIso || '') || nowMs - 16 * 60_000;
    const elapsedMin = Math.max(0, Math.round((nowMs - baseMs) / 60_000));
    if (j.urgent || elapsedMin >= 15) {
      items.push({
        id: j.id,
        kind: 'job',
        title: `#${j.jobNumber} · ${j.title}`,
        delayMinutes: Math.max(elapsedMin, j.urgent ? 18 : 15),
        severity: j.urgent && elapsedMin >= 20 ? 'critical' : 'warning',
        targetLabel: j.employerName,
      });
    }
  }

  for (const c of params.callouts) {
    if (c.status === 'arrived') continue;
    const baseMs = Date.parse(c.createdAtIso || '') || nowMs - 14 * 60_000;
    const elapsedMin = Math.max(0, Math.round((nowMs - baseMs) / 60_000));
    if (elapsedMin >= 12) {
      items.push({
        id: c.id,
        kind: 'callout',
        title: `Kuryer ${c.courierName} (${c.courierPlate})`,
        delayMinutes: elapsedMin,
        severity: elapsedMin >= 25 ? 'critical' : 'warning',
        targetLabel: c.storeName,
      });
    }
  }

  for (const t of params.tickets) {
    if (t.status === 'resolved') continue;
    const baseMs = Date.parse(t.createdAtIso || '') || nowMs;
    const elapsedMin = Math.max(0, Math.round((nowMs - baseMs) / 60_000));
    if (t.urgent || (t.status === 'open' && elapsedMin >= 10)) {
      items.push({
        id: t.id,
        kind: 'ticket',
        title: `${t.ticketNumber} · ${t.subject}`,
        delayMinutes: Math.max(elapsedMin, t.urgent ? 12 : 10),
        severity: t.urgent ? 'critical' : 'warning',
        targetLabel: t.requesterName,
      });
    }
  }

  return items.sort((a, b) => b.delayMinutes - a.delayMinutes).slice(0, 16);
}

export interface MarketLoadMetric {
  store: MarketStoreItem;
  activeCount: number;
  loadLevel: 'low' | 'medium' | 'high';
  nearestAltStore?: { id: string; name: string; distanceKm: number };
}

export function detectBusyMarkets(params: {
  stores: MarketStoreItem[];
  orders: MaterialOrder[];
}): MarketLoadMetric[] {
  return params.stores.map((store) => {
    const activeCount = params.orders.filter(
      (o) => o.storeId === store.id && o.status !== 'delivered' && o.status !== 'rejected'
    ).length;
    const loadLevel: MarketLoadMetric['loadLevel'] =
      activeCount >= 3 ? 'high' : activeCount >= 1 ? 'medium' : 'low';
    const others = params.stores.filter((s) => s.id !== store.id);
    let nearestAltStore: MarketLoadMetric['nearestAltStore'];
    if (others.length > 0) {
      const sorted = others
        .map((other) => ({
          id: other.id,
          name: other.name,
          distanceKm: estimateRoadDistanceKm(store.coords, other.coords, 'driving'),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
      nearestAltStore = sorted[0];
    }
    return { store, activeCount, loadLevel, nearestAltStore };
  });
}

const HEAVY_MATERIAL_KEYWORDS = [
  'sement',
  'armatur',
  'kərpic',
  'kerpic',
  'qum',
  'gips',
  'beton',
  'boru',
  'kafel',
  'taxta',
  'şifer',
  'sifer',
  'profil',
  'kisə',
  'kise',
];

export interface VehicleMismatchAlert {
  calloutId: string;
  courierName: string;
  currentVehicle: CourierVehicleType;
  recommendedVehicle: CourierVehicleType;
  reason: string;
}

export function detectVehicleMismatches(params: {
  orders: MaterialOrder[];
  callouts: CourierCallout[];
}): VehicleMismatchAlert[] {
  const alerts: VehicleMismatchAlert[] = [];
  for (const c of params.callouts) {
    if (c.vehicleType !== 'moto' && c.vehicleType !== 'sedan') continue;
    const matchingOrder = params.orders.find(
      (o) =>
        o.storeId === c.storeId &&
        o.status !== 'delivered' &&
        o.status !== 'rejected'
    );
    const itemsArr = matchingOrder?.itemsList ?? [];
    const itemsText = (
      matchingOrder?.itemsSummary ||
      itemsArr.join(' ') ||
      c.storeName ||
      ''
    ).toLowerCase();
    const hitHeavy = HEAVY_MATERIAL_KEYWORDS.find((kw) => itemsText.includes(kw));
    if (hitHeavy || itemsArr.length >= 4) {
      alerts.push({
        calloutId: c.id,
        courierName: c.courierName,
        currentVehicle: c.vehicleType,
        recommendedVehicle: hitHeavy === 'armatur' || hitHeavy === 'kərpic' ? 'truck' : 'pickup',
        reason: hitHeavy
          ? `Ağır material aşkarlandı (“${hitHeavy}”) — ${c.vehicleType} uyğun deyil`
          : `Çoxsaylı material (${itemsArr.length} bənd) — Pikap tövsiyə olunur`,
      });
    }
  }
  return alerts;
}

export interface SuspiciousActivityFlag {
  uid: string;
  displayName: string;
  score: number;
  reason: string;
  cancelledJobs: number;
  urgentJobs: number;
  openTickets: number;
}

export function detectSuspiciousActivity(params: {
  jobs: JobListing[];
  users: Array<{ uid: string; displayName: string }>;
  tickets: OperatorSupportTicket[];
}): SuspiciousActivityFlag[] {
  const flags: SuspiciousActivityFlag[] = [];
  for (const u of params.users) {
    const userJobs = params.jobs.filter((j) => j.employerId === u.uid);
    const cancelledJobs = userJobs.filter((j) => j.status === 'cancelled').length;
    const urgentJobs = userJobs.filter((j) => j.urgent && j.status === 'open').length;
    const openTickets = params.tickets.filter(
      (t) =>
        (t.requesterUid === u.uid || t.requesterName === u.displayName) &&
        t.status !== 'resolved'
    ).length;
    const score = cancelledJobs * 35 + urgentJobs * 20 + openTickets * 15;
    if (cancelledJobs >= 2 || urgentJobs >= 3 || openTickets >= 3 || score >= 60) {
      const reasons: string[] = [];
      if (cancelledJobs >= 2) reasons.push(`${cancelledJobs} ləğv edilmiş elan`);
      if (urgentJobs >= 3) reasons.push(`${urgentJobs} ardıcıl təcili elan`);
      if (openTickets >= 3) reasons.push(`${openTickets} açıq şikayət`);
      flags.push({
        uid: u.uid,
        displayName: u.displayName,
        score: Math.min(100, score),
        reason: reasons.join(', ') || 'Yüksək riskli aktivlik göstəricisi',
        cancelledJobs,
        urgentJobs,
        openTickets,
      });
    }
  }
  return flags.sort((a, b) => b.score - a.score).slice(0, 12);
}

// =========================================================================
// 9. OFFLINE 4-LANGUAGE CHAT TRANSLATOR (AZ / TR / RU / EN)
// =========================================================================

const PHRASE_TRANSLATIONS: Array<Record<LanguageCode, string>> = [
  {
    az: 'Salam',
    tr: 'Merhaba',
    ru: 'Здравствуйте',
    en: 'Hello',
  },
  {
    az: 'Təşəkkür edirəm',
    tr: 'Teşekkür ederim',
    ru: 'Спасибо',
    en: 'Thank you',
  },
  {
    az: 'Zəhmət olmasa gözləyin',
    tr: 'Lütfen bekleyin',
    ru: 'Пожалуйста, подождите',
    en: 'Please wait',
  },
  {
    az: 'usta gecikir',
    tr: 'usta gecikiyor',
    ru: 'мастер задерживается',
    en: 'the technician is delayed',
  },
  {
    az: 'kuryer yoldadır',
    tr: 'kurye yolda',
    ru: 'курьер в пути',
    en: 'the courier is on the way',
  },
  {
    az: 'sifariş təsdiqləndi',
    tr: 'sipariş onaylandı',
    ru: 'заказ подтверждён',
    en: 'order confirmed',
  },
  {
    az: 'ünvanı dəqiqləşdirin',
    tr: 'adresi netleştirin',
    ru: 'уточните адрес',
    en: 'please confirm the address',
  },
  {
    az: 'kömək edin',
    tr: 'yardım edin',
    ru: 'помогите',
    en: 'please help',
  },
  {
    az: 'həll olundu',
    tr: 'çözüldü',
    ru: 'решено',
    en: 'resolved',
  },
  {
    az: 'dəqiqəyə çatacaq',
    tr: 'dakika içinde ulaşacak',
    ru: 'будет через несколько минут',
    en: 'will arrive shortly',
  },
];

export function translateOperatorText(text: string, targetLang: LanguageCode): string {
  const clean = text.trim();
  if (!clean) return '';
  let result = clean;
  for (const dict of PHRASE_TRANSLATIONS) {
    const replacement = dict[targetLang];
    for (const srcLang of ['az', 'tr', 'ru', 'en'] as const) {
      if (srcLang === targetLang) continue;
      const needle = dict[srcLang];
      const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped, 'gi');
      result = result.replace(re, replacement);
    }
  }
  const tag = targetLang.toUpperCase();
  return `[${tag}] ${result}`;
}

// =========================================================================
// 10. CSV DAILY OPERATOR REPORT GENERATOR
// =========================================================================

function csvEscape(v: string | number): string {
  const s = String(v ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export function buildOperatorDailyReportCsv(params: {
  operatorName: string;
  shiftLabel: string;
  calls: OperatorSipCall[];
  tickets: OperatorSupportTicket[];
  escalations: OperatorEscalationItem[];
  tasks: OperatorDailyTask[];
  handovers: ShiftHandoverEntry[];
}): string {
  const resolvedTickets = params.tickets.filter((t) => t.status === 'resolved').length;
  const openTickets = params.tickets.filter((t) => t.status !== 'resolved').length;
  const answeredCalls = params.calls.filter((c) => c.status !== 'missed').length;
  const doneTasks = params.tasks.filter((t) => t.done).length;
  const lines = [
    ['Sahə', 'Göstərici', 'Tarix'].map(csvEscape).join(','),
    ['Operator', params.operatorName, new Date().toISOString()].map(csvEscape).join(','),
    ['Növbə', params.shiftLabel, ''].map(csvEscape).join(','),
    ['Ümumi biletlər', params.tickets.length, ''].map(csvEscape).join(','),
    ['Açıq/İcrada biletlər', openTickets, ''].map(csvEscape).join(','),
    ['Həll olunmuş biletlər', resolvedTickets, ''].map(csvEscape).join(','),
    ['Ümumi SIP zənglər', params.calls.length, ''].map(csvEscape).join(','),
    ['Cavablanan SIP zənglər', answeredCalls, ''].map(csvEscape).join(','),
    ['Eskalasiyalar', params.escalations.length, ''].map(csvEscape).join(','),
    ['Tamamlanmış tapşırıqlar', `${doneTasks}/${params.tasks.length}`, ''].map(csvEscape).join(','),
    ['Növbə təhvil-təslimləri', params.handovers.length, ''].map(csvEscape).join(','),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}
