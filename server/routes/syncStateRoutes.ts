import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { Router, type Request, type Response } from 'express';
import {
  mergeCourierCalloutsJson,
  mergeMarketCustomStoresJson,
  mergeMarketOrdersJson,
} from '../../src/services/syncCrdt.ts';

export interface SyncedKeyEntry {
  value: string;
  updatedAtMs: number;
}

export type ClientPlatformKind = 'pc_web' | 'android' | 'apple';

export interface OnlinePlatformsSnapshot {
  pcWeb: number;
  android: number;
  apple: number;
  totalDevices: number;
}

export interface ConnectedDeviceSession {
  clientId: string;
  platform: ClientPlatformKind;
  ip: string;
  userAgentShort: string;
  lat: number;
  lng: number;
  cityLabel: string;
  geoSource: 'gps' | 'ip_estimate' | 'local_baku';
  lastSeenAtIso: string;
  connectedViaSse: boolean;
}

export interface SyncStoreTelemetry {
  stateVersion: number;
  keyCount: number;
  sseConnections: number;
  totalReads: number;
  totalWrites: number;
  unchangedHits: number;
  avgStoreLatencyMs: number;
  payloadBytesEstimate: number;
  onlinePlatforms: OnlinePlatformsSnapshot;
  connectedDevices: ConnectedDeviceSession[];
}

export function extractClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  const rawFirst = Array.isArray(xff)
    ? xff[0]
    : typeof xff === 'string'
      ? xff.split(',')[0]
      : '';
  let ip = (rawFirst || req.ip || req.socket?.remoteAddress || '127.0.0.1').trim();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') ip = '127.0.0.1';
  return ip.slice(0, 64) || '127.0.0.1';
}

export function summarizeUserAgent(ua: string, platform: ClientPlatformKind): string {
  const safeUa = ua || '';
  if (platform === 'android') {
    if (/wv|worklife/i.test(safeUa)) return 'WorkLife Android APK';
    return 'Chrome · Android';
  }
  if (platform === 'apple') {
    if (/iphone|ipad|ipod/i.test(safeUa)) return 'Safari · iOS';
    return 'Safari · macOS';
  }
  const browser = /edg\//i.test(safeUa)
    ? 'Edge'
    : /firefox/i.test(safeUa)
      ? 'Firefox'
      : /chrome/i.test(safeUa)
        ? 'Chrome'
        : 'Web Brauzer';
  const os = /windows/i.test(safeUa)
    ? 'Windows PC'
    : /linux/i.test(safeUa)
      ? 'Linux PC'
      : 'PC';
  return `${browser} · ${os}`;
}

function stableHashOffset(seed: string): { dLat: number; dLng: number } {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  const angle = ((Math.abs(h) % 360) * Math.PI) / 180;
  const radius = 0.004 + (Math.abs(h >> 4) % 12) * 0.0018;
  return {
    dLat: Number((Math.sin(angle) * radius).toFixed(5)),
    dLng: Number((Math.cos(angle) * radius).toFixed(5)),
  };
}

const ipGeoCache = new Map<string, { lat: number; lng: number; cityLabel: string; fetchedAtMs: number }>();
const inFlightIpLookups = new Set<string>();
const IP_GEO_TTL_MS = 12 * 60 * 60 * 1000;
const IP_GEO_MAX_CACHE = 500;

function isPrivateOrLocalIp(ip: string): boolean {
  return (
    !ip ||
    ip === '127.0.0.1' ||
    ip === 'localhost' ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    ip.startsWith('172.16.') ||
    ip.startsWith('172.17.') ||
    ip.startsWith('172.18.') ||
    ip.startsWith('172.19.') ||
    ip.startsWith('172.2') ||
    ip.startsWith('172.30.') ||
    ip.startsWith('172.31.')
  );
}

function scheduleIpGeoLookup(
  ip: string,
  onResolved: (geo: { lat: number; lng: number; cityLabel: string }) => void
): void {
  if (process.env.NODE_ENV === 'test' || isPrivateOrLocalIp(ip)) return;
  const cached = ipGeoCache.get(ip);
  if (cached && Date.now() - cached.fetchedAtMs < IP_GEO_TTL_MS) return;
  if (inFlightIpLookups.has(ip) || typeof fetch === 'undefined') return;

  inFlightIpLookups.add(ip);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  void fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: controller.signal })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: unknown) => {
      if (!data || typeof data !== 'object') return;
      const obj = data as {
        success?: boolean;
        latitude?: number;
        longitude?: number;
        city?: string;
        country?: string;
      };
      if (
        obj.success === true &&
        typeof obj.latitude === 'number' &&
        typeof obj.longitude === 'number' &&
        Number.isFinite(obj.latitude) &&
        Number.isFinite(obj.longitude)
      ) {
        const cityLabel = [obj.city, obj.country].filter(Boolean).join(', ') || 'IP Mövqe';
        const entry = {
          lat: Number(obj.latitude.toFixed(5)),
          lng: Number(obj.longitude.toFixed(5)),
          cityLabel: `${cityLabel} (IP)`,
          fetchedAtMs: Date.now(),
        };
        if (ipGeoCache.size >= IP_GEO_MAX_CACHE) {
          const oldest = ipGeoCache.keys().next().value;
          if (oldest !== undefined) ipGeoCache.delete(oldest);
        }
        ipGeoCache.set(ip, entry);
        onResolved(entry);
      }
    })
    .catch(() => {
      // Non-fatal fallback
    })
    .finally(() => {
      clearTimeout(timer);
      inFlightIpLookups.delete(ip);
    });
}

export function resolveClientCoords(
  req: Request,
  clientId: string,
  ip: string
): { lat: number; lng: number; cityLabel: string; geoSource: 'gps' | 'ip_estimate' | 'local_baku' } {
  const qLat = typeof req.query.lat === 'string' ? Number(req.query.lat) : Number(req.headers['x-worklife-lat']);
  const qLng = typeof req.query.lng === 'string' ? Number(req.query.lng) : Number(req.headers['x-worklife-lng']);
  if (
    Number.isFinite(qLat) &&
    Number.isFinite(qLng) &&
    Math.abs(qLat) <= 90 &&
    Math.abs(qLng) <= 180 &&
    !(qLat === 0 && qLng === 0)
  ) {
    return {
      lat: Number(qLat.toFixed(5)),
      lng: Number(qLng.toFixed(5)),
      cityLabel: 'Dəqiq GPS',
      geoSource: 'gps',
    };
  }
  const isLocal = isPrivateOrLocalIp(ip);
  if (!isLocal) {
    const cached = ipGeoCache.get(ip);
    if (cached && Date.now() - cached.fetchedAtMs < IP_GEO_TTL_MS) {
      return {
        lat: cached.lat,
        lng: cached.lng,
        cityLabel: cached.cityLabel,
        geoSource: 'ip_estimate',
      };
    }
  }
  const { dLat, dLng } = stableHashOffset(`${clientId}:${ip}`);
  return {
    lat: Number((40.4093 + dLat).toFixed(5)),
    lng: Number((49.8671 + dLng).toFixed(5)),
    cityLabel: isLocal ? 'Bakı, Azərbaycan (Lokal)' : 'Bakı, Azərbaycan (IP)',
    geoSource: isLocal ? 'local_baku' : 'ip_estimate',
  };
}

export function buildDeviceSessionFromRequest(
  req: Request,
  connectedViaSse = false
): ConnectedDeviceSession {
  const platform = detectPlatformFromRequest(req);
  const clientId = getClientKeyFromRequest(req, platform);
  const ip = extractClientIp(req);
  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
  const geo = resolveClientCoords(req, clientId, ip);
  return {
    clientId,
    platform,
    ip,
    userAgentShort: summarizeUserAgent(ua, platform),
    lat: geo.lat,
    lng: geo.lng,
    cityLabel: geo.cityLabel,
    geoSource: geo.geoSource,
    lastSeenAtIso: new Date().toISOString(),
    connectedViaSse,
  };
}

export function detectPlatformFromRequest(req: Request): ClientPlatformKind {
  const queryPlatform = typeof req.query.platform === 'string' ? req.query.platform.trim().toLowerCase() : '';
  const headerPlatform = typeof req.headers['x-worklife-platform'] === 'string' ? req.headers['x-worklife-platform'].trim().toLowerCase() : '';
  const explicit = queryPlatform || headerPlatform;
  if (explicit === 'android' || explicit === 'apple' || explicit === 'pc_web') {
    return explicit;
  }
  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim().toLowerCase() : '';
  if (/android/i.test(ua) || origin === 'https://localhost') return 'android';
  if (/iphone|ipad|ipod|macintosh|mac os x/i.test(ua) || origin === 'capacitor://localhost') return 'apple';
  return 'pc_web';
}

function getClientKeyFromRequest(req: Request, platform: ClientPlatformKind): string {
  const qId = typeof req.query.clientId === 'string' ? req.query.clientId.trim().slice(0, 80) : '';
  const hId = typeof req.headers['x-worklife-client-id'] === 'string' ? req.headers['x-worklife-client-id'].trim().slice(0, 80) : '';
  if (qId || hId) return qId || hId;
  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 48) : 'ua';
  return `${platform}:${req.ip || 'local'}:${ua}`;
}

export interface SyncStateRouterOptions {
  persistFilePath?: string | null;
  onTelemetryReady?: (getter: () => SyncStoreTelemetry) => void;
  onClientRegistrarReady?: (
    registrar: (req: Request) => {
      onlinePlatforms: OnlinePlatformsSnapshot;
      connectedDevices: ConnectedDeviceSession[];
    }
  ) => void;
}

export const ALLOWED_SYNC_KEYS = new Set<string>([
  'worklife_jobs_v3',
  'worklife_persistent_inprogress_jobs_v1',
  'worklife_persistent_completed_jobs_v1',
  'worklife_market_orders_v1',
  'worklife_market_blocked_workers_v1',
  'worklife_market_promos_v1',
  'worklife_market_custom_products_v1',
  'worklife_courier_callouts_v1',
  'worklife_courier_qr_registry_v4',
  'worklife_active_courier_qr_v1',
  'worklife_personal_couriers_v1',
  'worklife_job_chat_threads_v3',
  'worklife_personal_messages_v4',
  'worklife_support_chat_v1',
  'worklife_user_suggestions_v1',
  'worklife_companies_v3',
  'worklife_vacancies_v3',
  'worklife_invoices_v3',
  'worklife_emas_contracts_v3',
  'worklife_smetas_v3',
  'worklife_accounting_ledger_v3',
  'worklife_cargo_fleet_config_v4',
  'worklife_used_8digit_id_codes_v1',
  'worklife_deleted_job_ids_v1',
  'worklife_deleted_callout_ids_v1',
  'worklife_qr_v4',
  'worklife_user_directory_v1',
  'worklife_online_presence_v1',
  'worklife_wallet_v1',
  'worklife_market_custom_stores_v1',
  'worklife_admin_config_v1',
  'worklife_receipts_invoices_v1',
  'worklife_executive_letters_v1',
  'worklife_company_entities_v1',
  'worklife_user_sanctions_v1',
  'worklife_support_operators_v1',
  'worklife_operator_tickets_v1',
  'worklife_operator_calls_v1',
  'worklife_operator_escalations_v1',
  'worklife_operator_tasks_v1',
  'worklife_operator_templates_v1',
  'worklife_operator_prefs_v1',
  'worklife_operator_handovers_v1',
  'worklife_operator_team_chat_v1',
  'worklife_operator_sos_v1',
  'worklife_operator_broadcasts_v1',
  'worklife_operator_callbacks_v1',
  'worklife_marketing_goals_v1',
  'worklife_marketing_prefs_v1',
  'worklife_staff_accounts_v1',
  'worklife_staff_exchange_v1',
  'worklife_custom_blueprint_v1',
  'worklife_system_errors_v1',
  'worklife_audit_ledger_v3',
  'worklife_archive_v1',
  'worklife_hr_suite_v1',
  'worklife_security_soc_v1',
]);

const MANAGEMENT_NAMES = new Set(['*admin*', '*superadmin*', 'admin', 'super admin', 'superadmin']);
const MANAGEMENT_EMAILS = new Set(['admin@worklife.az', 'superadmin@worklife.az']);

interface DirectoryLikeEntry {
  uid?: string;
  userIdCode?: string;
  displayName?: string;
  email?: string;
  accountType?: string;
  accountStatus?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
  lastSeenAtIso?: string;
  [key: string]: unknown;
}

interface PresenceLikeEntry {
  uid?: string;
  displayName?: string;
  email?: string;
  accountType?: string;
  online?: boolean;
  lastSeenAtMs?: number;
  [key: string]: unknown;
}

function isManagementUserRecord(item: Partial<DirectoryLikeEntry & PresenceLikeEntry>): boolean {
  const acctType = typeof item.accountType === 'string' ? item.accountType.trim().toLowerCase() : '';
  if (acctType === 'admin' || acctType === 'super_admin') return true;
  const name = typeof item.displayName === 'string' ? item.displayName.trim().toLowerCase() : '';
  if (MANAGEMENT_NAMES.has(name)) return true;
  const email = typeof item.email === 'string' ? item.email.trim().toLowerCase() : '';
  if (MANAGEMENT_EMAILS.has(email)) return true;
  const uid = typeof item.uid === 'string' ? item.uid.trim().toLowerCase() : '';
  if (uid === 'usr_admin' || uid === 'usr_super' || uid.startsWith('subadmin_')) return true;
  return false;
}

function getDeletedUidSetFromSanctions(sanctionsJson?: string): Set<string> {
  const deleted = new Set<string>();
  if (!sanctionsJson) return deleted;
  try {
    const parsed = JSON.parse(sanctionsJson) as unknown;
    if (!Array.isArray(parsed)) return deleted;
    for (const s of parsed) {
      if (!s || typeof s !== 'object') continue;
      const rec = s as { active?: unknown; kind?: unknown; targetUid?: unknown };
      if (rec.active === true && rec.kind === 'deleted' && typeof rec.targetUid === 'string') {
        deleted.add(rec.targetUid);
      }
    }
  } catch {
    // Ignore corrupt sanctions JSON
  }
  return deleted;
}

function parseEntryRecencyMs(entry: DirectoryLikeEntry): number {
  const updated = typeof entry.updatedAtIso === 'string' ? Date.parse(entry.updatedAtIso) : 0;
  const seen = typeof entry.lastSeenAtIso === 'string' ? Date.parse(entry.lastSeenAtIso) : 0;
  return Math.max(Number.isFinite(updated) ? updated : 0, Number.isFinite(seen) ? seen : 0);
}

function pickEarlierIso(a?: string, b?: string): string | undefined {
  const ta = a ? Date.parse(a) : NaN;
  const tb = b ? Date.parse(b) : NaN;
  if (Number.isFinite(ta) && Number.isFinite(tb)) return ta <= tb ? a : b;
  return Number.isFinite(ta) ? a : Number.isFinite(tb) ? b : a || b;
}

function pickLaterIso(a?: string, b?: string): string | undefined {
  const ta = a ? Date.parse(a) : NaN;
  const tb = b ? Date.parse(b) : NaN;
  if (Number.isFinite(ta) && Number.isFinite(tb)) return ta >= tb ? a : b;
  return Number.isFinite(ta) ? a : Number.isFinite(tb) ? b : a || b;
}

function mergeUserDirectoryJson(
  existingValue: string | undefined,
  incomingValue: string,
  deletedUids: Set<string>
): string {
  try {
    const existingArr = existingValue ? (JSON.parse(existingValue) as unknown) : [];
    const incomingArr = JSON.parse(incomingValue) as unknown;
    if (!Array.isArray(incomingArr)) return incomingValue;

    const mergedByUid = new Map<string, DirectoryLikeEntry>();
    const absorb = (arr: unknown) => {
      if (!Array.isArray(arr)) return;
      for (const raw of arr) {
        if (!raw || typeof raw !== 'object') continue;
        const entry = raw as DirectoryLikeEntry;
        const uid = typeof entry.uid === 'string' ? entry.uid.trim() : '';
        if (!uid) continue;
        if (deletedUids.has(uid) || entry.accountStatus === 'deleted' || isManagementUserRecord(entry)) {
          continue;
        }
        const prev = mergedByUid.get(uid);
        if (!prev) {
          mergedByUid.set(uid, entry);
          continue;
        }
        const newer = parseEntryRecencyMs(entry) >= parseEntryRecencyMs(prev) ? entry : prev;
        const older = newer === entry ? prev : entry;
        mergedByUid.set(uid, {
          ...older,
          ...newer,
          createdAtIso: pickEarlierIso(prev.createdAtIso, entry.createdAtIso),
          lastSeenAtIso: pickLaterIso(prev.lastSeenAtIso, entry.lastSeenAtIso),
        });
      }
    };

    absorb(existingArr);
    absorb(incomingArr);

    const sorted = Array.from(mergedByUid.values())
      .sort((a, b) => parseEntryRecencyMs(b) - parseEntryRecencyMs(a))
      .slice(0, 500);
    return JSON.stringify(sorted);
  } catch {
    return incomingValue;
  }
}

function mergeOnlinePresenceJson(
  existingValue: string | undefined,
  incomingValue: string,
  deletedUids: Set<string>
): string {
  try {
    const existingObj = existingValue ? (JSON.parse(existingValue) as unknown) : {};
    const incomingObj = JSON.parse(incomingValue) as unknown;
    if (!incomingObj || typeof incomingObj !== 'object' || Array.isArray(incomingObj)) {
      return incomingValue;
    }

    const merged: Record<string, PresenceLikeEntry> = {};
    const absorb = (source: unknown) => {
      if (!source || typeof source !== 'object' || Array.isArray(source)) return;
      for (const [keyUid, raw] of Object.entries(source as Record<string, unknown>)) {
        if (!raw || typeof raw !== 'object') continue;
        const entry = raw as PresenceLikeEntry;
        const uid = typeof entry.uid === 'string' && entry.uid.trim() ? entry.uid.trim() : keyUid;
        if (!uid || deletedUids.has(uid) || isManagementUserRecord(entry)) continue;
        const prev = merged[uid];
        const ts = typeof entry.lastSeenAtMs === 'number' && Number.isFinite(entry.lastSeenAtMs)
          ? entry.lastSeenAtMs
          : 0;
        const prevTs =
          prev && typeof prev.lastSeenAtMs === 'number' && Number.isFinite(prev.lastSeenAtMs)
            ? prev.lastSeenAtMs
            : -1;
        if (!prev || ts >= prevTs) {
          merged[uid] = { ...entry, uid, lastSeenAtMs: ts };
        }
      }
    };

    absorb(existingObj);
    absorb(incomingObj);
    return JSON.stringify(merged);
  } catch {
    return incomingValue;
  }
}

function mergeStringArrayUnionJson(existingValue: string | undefined, incomingValue: string): string {
  try {
    const existingArr = existingValue ? (JSON.parse(existingValue) as unknown) : [];
    const incomingArr = JSON.parse(incomingValue) as unknown;
    if (!Array.isArray(incomingArr)) return incomingValue;
    const seen = new Set<string>();
    const combined: string[] = [];
    for (const item of [...(Array.isArray(existingArr) ? existingArr : []), ...incomingArr]) {
      if (typeof item === 'string' && item && !seen.has(item)) {
        seen.add(item);
        combined.push(item);
      }
    }
    return JSON.stringify(combined.slice(0, 1000));
  } catch {
    return incomingValue;
  }
}

interface AuditLedgerLikeEntry {
  id?: string;
  sequence?: number;
  timestampIso?: string;
  [key: string]: unknown;
}

/**
 * Append-only union merge for hash-chained audit ledger entries so fresh devices
 * can never truncate or delete historical server audit logs.
 */
function mergeAuditLedgerJson(existingValue: string | undefined, incomingValue: string): string {
  try {
    const existingArr = existingValue ? (JSON.parse(existingValue) as unknown) : [];
    const incomingArr = JSON.parse(incomingValue) as unknown;
    if (!Array.isArray(incomingArr)) return existingValue ?? incomingValue;

    const byId = new Map<string, AuditLedgerLikeEntry>();
    for (const src of [existingArr, incomingArr]) {
      if (!Array.isArray(src)) continue;
      for (const raw of src) {
        if (!raw || typeof raw !== 'object') continue;
        const entry = raw as AuditLedgerLikeEntry;
        const id = typeof entry.id === 'string' ? entry.id.trim() : '';
        if (!id || byId.has(id)) continue;
        byId.set(id, entry);
      }
    }

    return JSON.stringify(
      Array.from(byId.values())
        .sort((a, b) => {
          const seqDiff = (Number(b.sequence) || 0) - (Number(a.sequence) || 0);
          if (seqDiff !== 0) return seqDiff;
          return String(b.timestampIso || '').localeCompare(String(a.timestampIso || ''));
        })
        .slice(0, 1000)
    );
  } catch {
    return existingValue ?? incomingValue;
  }
}

const CRDT_MERGED_KEYS = new Set<string>([
  'worklife_user_directory_v1',
  'worklife_online_presence_v1',
  'worklife_used_8digit_id_codes_v1',
  'worklife_deleted_job_ids_v1',
  'worklife_deleted_callout_ids_v1',
  'worklife_market_orders_v1',
  'worklife_market_custom_stores_v1',
  'worklife_courier_callouts_v1',
  'worklife_qr_v4',
  'worklife_audit_ledger_v3',
]);

interface RelayEnvelopeServer {
  v?: number;
  updatedAtMs?: number;
  users?: DirectoryLikeEntry[];
  presence?: Record<string, PresenceLikeEntry>;
  adminConfig?: Record<string, unknown>;
  receipts?: Array<{ id?: string; [k: string]: unknown }>;
  sanctions?: Array<{ id?: string; active?: boolean; [k: string]: unknown }>;
  letters?: Array<{ id?: string; [k: string]: unknown }>;
  companies?: Array<{ id?: string; [k: string]: unknown }>;
  operators?: Array<{ id?: string; [k: string]: unknown }>;
  errors?: Array<{ id?: string; resolved?: boolean; [k: string]: unknown }>;
}

function mergeArrayByIdServer<T extends { id?: string }>(
  existingArr: T[],
  incomingArr: T[],
  resolveConflict?: (a: T, b: T) => T,
  maxItems = 500
): T[] {
  const byId = new Map<string, T>();
  for (const item of existingArr) {
    if (item && typeof item.id === 'string' && item.id) byId.set(item.id, item);
  }
  for (const item of incomingArr) {
    if (!item || typeof item.id !== 'string' || !item.id) continue;
    const prev = byId.get(item.id);
    byId.set(
      item.id,
      prev ? (resolveConflict ? resolveConflict(prev, item) : { ...prev, ...item }) : item
    );
  }
  return Array.from(byId.values()).slice(0, maxItems);
}

function mergeRelayEnvelopeJson(
  existingValue: string | undefined,
  incomingValue: string,
  deletedUids: Set<string>
): string {
  try {
    const incomingObj = JSON.parse(incomingValue) as RelayEnvelopeServer;
    if (!incomingObj || typeof incomingObj !== 'object' || incomingObj.v !== 1) {
      return incomingValue;
    }
    const existingObj: RelayEnvelopeServer = existingValue
      ? (JSON.parse(existingValue) as RelayEnvelopeServer)
      : {};

    const sanctions = mergeArrayByIdServer(
      Array.isArray(existingObj.sanctions) ? existingObj.sanctions : [],
      Array.isArray(incomingObj.sanctions) ? incomingObj.sanctions : [],
      (a, b) => ({ ...a, ...b, active: a.active === false || b.active === false ? false : Boolean(b.active ?? a.active) })
    );
    const allDeleted = new Set<string>(deletedUids);
    for (const s of sanctions) {
      if (s.active !== false && s.kind === 'deleted' && typeof s.targetUid === 'string') {
        allDeleted.add(s.targetUid);
      }
    }

    const users = JSON.parse(
      mergeUserDirectoryJson(
        JSON.stringify(Array.isArray(existingObj.users) ? existingObj.users : []),
        JSON.stringify(Array.isArray(incomingObj.users) ? incomingObj.users : []),
        allDeleted
      )
    ) as DirectoryLikeEntry[];

    const presence = JSON.parse(
      mergeOnlinePresenceJson(
        JSON.stringify(existingObj.presence || {}),
        JSON.stringify(incomingObj.presence || {}),
        allDeleted
      )
    ) as Record<string, PresenceLikeEntry>;

    const exAdmin = existingObj.adminConfig;
    const inAdmin = incomingObj.adminConfig;
    let adminConfig = inAdmin ?? exAdmin;
    if (exAdmin && inAdmin) {
      const tEx = Date.parse(String(exAdmin.updatedAtIso || '')) || 0;
      const tIn = Date.parse(String(inAdmin.updatedAtIso || '')) || 0;
      adminConfig = tIn >= tEx ? inAdmin : exAdmin;
    }

    const receipts = mergeArrayByIdServer(
      Array.isArray(existingObj.receipts) ? existingObj.receipts : [],
      Array.isArray(incomingObj.receipts) ? incomingObj.receipts : []
    );
    const letters = mergeArrayByIdServer(
      Array.isArray(existingObj.letters) ? existingObj.letters : [],
      Array.isArray(incomingObj.letters) ? incomingObj.letters : []
    );
    const companies = mergeArrayByIdServer(
      Array.isArray(existingObj.companies) ? existingObj.companies : [],
      Array.isArray(incomingObj.companies) ? incomingObj.companies : []
    );
    const operators = mergeArrayByIdServer(
      Array.isArray(existingObj.operators) ? existingObj.operators : [],
      Array.isArray(incomingObj.operators) ? incomingObj.operators : []
    );
    const errors = mergeArrayByIdServer(
      Array.isArray(existingObj.errors) ? existingObj.errors : [],
      Array.isArray(incomingObj.errors) ? incomingObj.errors : [],
      (a, b) => ({ ...a, ...b, resolved: Boolean(a.resolved || b.resolved) }),
      120
    );

    const out: RelayEnvelopeServer = {
      v: 1,
      updatedAtMs: Math.max(Number(existingObj.updatedAtMs) || 0, Number(incomingObj.updatedAtMs) || 0, Date.now()),
    };
    if (users.length > 0) out.users = users;
    if (Object.keys(presence).length > 0) out.presence = presence;
    if (adminConfig) out.adminConfig = adminConfig;
    if (receipts.length > 0) out.receipts = receipts;
    if (sanctions.length > 0) out.sanctions = sanctions;
    if (letters.length > 0) out.letters = letters;
    if (companies.length > 0) out.companies = companies;
    if (operators.length > 0) out.operators = operators;
    if (errors.length > 0) out.errors = errors;
    return JSON.stringify(out);
  } catch {
    return incomingValue;
  }
}

interface JobRecordMinimal {
  id?: string;
  status?: string;
  [key: string]: unknown;
}

/**
 * Guarantees server-side immutability of completed jobs:
 * Any completed job already persisted on the server can never be deleted by an incoming sync payload.
 */
function mergePreservingCompletedJobs(existingValue: string | undefined, incomingValue: string): string {
  if (!existingValue) return incomingValue;
  try {
    const existingArr = JSON.parse(existingValue) as unknown;
    const incomingArr = JSON.parse(incomingValue) as unknown;
    if (!Array.isArray(existingArr) || !Array.isArray(incomingArr)) return incomingValue;

    const incomingById = new Map<string, JobRecordMinimal>();
    for (const item of incomingArr) {
      if (item && typeof item === 'object' && typeof (item as JobRecordMinimal).id === 'string') {
        incomingById.set((item as JobRecordMinimal).id!, item as JobRecordMinimal);
      }
    }

    const preservedCompleted: JobRecordMinimal[] = [];
    for (const prevItem of existingArr) {
      if (!prevItem || typeof prevItem !== 'object') continue;
      const typed = prevItem as JobRecordMinimal;
      if (typed.status === 'completed' && typeof typed.id === 'string') {
        const match = incomingById.get(typed.id);
        if (!match) {
          preservedCompleted.push(typed);
        } else if (match.status !== 'completed') {
          // Never allow downgrading a completed job back to open/cancelled
          incomingById.set(typed.id, { ...match, ...typed, status: 'completed' });
        }
      }
    }

    if (preservedCompleted.length === 0) {
      return JSON.stringify(
        incomingArr.map((item) => {
          if (item && typeof item === 'object' && typeof (item as JobRecordMinimal).id === 'string') {
            return incomingById.get((item as JobRecordMinimal).id!) ?? item;
          }
          return item;
        })
      );
    }

    return JSON.stringify([...incomingArr, ...preservedCompleted]);
  } catch {
    return incomingValue;
  }
}

interface PersistedSnapshot {
  version: number;
  updatedAtIso: string;
  keys: Record<string, SyncedKeyEntry>;
}

/**
 * Multi-device shared state & real-time SSE router for cross-phone WorkLife sync.
 */
export function createSyncStateRouter(options: SyncStateRouterOptions = {}) {
  const router = Router();
  const persistPath =
    options.persistFilePath === undefined
      ? path.resolve(process.cwd(), '.worklife-sync-state.json')
      : options.persistFilePath;

  const serverBootId = `boot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  let version = 0;
  let updatedAtIso = new Date().toISOString();
  const keys: Record<string, SyncedKeyEntry> = {};
  const sseClients = new Set<Response>();
  const sseClientMeta = new Map<Response, ConnectedDeviceSession>();
  const activeClients = new Map<string, { session: ConnectedDeviceSession; lastSeenMs: number }>();
  const ACTIVE_CLIENT_TTL_MS = 45_000;
  const MAX_ACTIVE_CLIENTS = 500;
  let totalReads = 0;
  let totalWrites = 0;
  let unchangedHits = 0;
  let storeLatencySumMs = 0;
  let storeOpCount = 0;

  const pruneActiveClients = (nowMs: number) => {
    for (const [cid, entry] of activeClients) {
      if (nowMs - entry.lastSeenMs > ACTIVE_CLIENT_TTL_MS) {
        activeClients.delete(cid);
      }
    }
    while (activeClients.size > MAX_ACTIVE_CLIENTS) {
      const oldestKey = activeClients.keys().next().value;
      if (oldestKey === undefined) break;
      activeClients.delete(oldestKey);
    }
  };

  const recordActiveClient = (req: Request, viaSse = false): ConnectedDeviceSession => {
    const nowMs = Date.now();
    const prev = activeClients.get(getClientKeyFromRequest(req, detectPlatformFromRequest(req)));
    const next = buildDeviceSessionFromRequest(req, viaSse || Boolean(prev?.session.connectedViaSse));
    if (prev?.session.geoSource === 'gps' && next.geoSource !== 'gps') {
      next.lat = prev.session.lat;
      next.lng = prev.session.lng;
      next.cityLabel = prev.session.cityLabel;
      next.geoSource = 'gps';
    }
    activeClients.set(next.clientId, { session: next, lastSeenMs: nowMs });
    if (next.geoSource !== 'gps' && !isPrivateOrLocalIp(next.ip)) {
      scheduleIpGeoLookup(next.ip, (geo) => {
        const cur = activeClients.get(next.clientId);
        if (cur && cur.session.geoSource !== 'gps') {
          cur.session.lat = geo.lat;
          cur.session.lng = geo.lng;
          cur.session.cityLabel = geo.cityLabel;
          cur.session.geoSource = 'ip_estimate';
        }
        for (const meta of sseClientMeta.values()) {
          if (meta.ip === next.ip && meta.geoSource !== 'gps') {
            meta.lat = geo.lat;
            meta.lng = geo.lng;
            meta.cityLabel = geo.cityLabel;
            meta.geoSource = 'ip_estimate';
          }
        }
      });
    }
    pruneActiveClients(nowMs);
    return next;
  };

  const getConnectedDevicesSnapshot = (): ConnectedDeviceSession[] => {
    const nowMs = Date.now();
    pruneActiveClients(nowMs);
    const dedup = new Map<string, ConnectedDeviceSession>();
    for (const [cid, entry] of activeClients) {
      dedup.set(cid, { ...entry.session });
    }
    for (const meta of sseClientMeta.values()) {
      const existing = dedup.get(meta.clientId);
      dedup.set(meta.clientId, {
        ...(existing ?? meta),
        ...meta,
        connectedViaSse: true,
        lat: existing?.geoSource === 'gps' ? existing.lat : meta.lat,
        lng: existing?.geoSource === 'gps' ? existing.lng : meta.lng,
        cityLabel: existing?.geoSource === 'gps' ? existing.cityLabel : meta.cityLabel,
        geoSource: existing?.geoSource === 'gps' ? 'gps' : meta.geoSource,
      });
    }
    return Array.from(dedup.values()).sort((a, b) =>
      b.lastSeenAtIso.localeCompare(a.lastSeenAtIso)
    );
  };

  const getOnlinePlatformsSnapshot = (): OnlinePlatformsSnapshot => {
    const devices = getConnectedDevicesSnapshot();
    let pcWeb = 0;
    let android = 0;
    let apple = 0;
    for (const dev of devices) {
      if (dev.platform === 'pc_web') pcWeb += 1;
      else if (dev.platform === 'android') android += 1;
      else if (dev.platform === 'apple') apple += 1;
    }
    return {
      pcWeb,
      android,
      apple,
      totalDevices: pcWeb + android + apple,
    };
  };

  if (options.onClientRegistrarReady) {
    options.onClientRegistrarReady((req: Request) => {
      recordActiveClient(req);
      return {
        onlinePlatforms: getOnlinePlatformsSnapshot(),
        connectedDevices: getConnectedDevicesSnapshot(),
      };
    });
  }

  const recordStoreOp = (durationMs: number) => {
    storeLatencySumMs += Math.max(0.1, durationMs);
    storeOpCount += 1;
    if (storeOpCount > 2000) {
      storeLatencySumMs = (storeLatencySumMs / storeOpCount) * 200;
      storeOpCount = 200;
    }
  };

  if (options.onTelemetryReady) {
    options.onTelemetryReady(() => {
      let payloadBytesEstimate = 0;
      for (const entry of Object.values(keys)) {
        payloadBytesEstimate += entry.value.length;
      }
      return {
        stateVersion: version,
        keyCount: Object.keys(keys).length,
        sseConnections: sseClients.size,
        totalReads,
        totalWrites,
        unchangedHits,
        avgStoreLatencyMs:
          storeOpCount > 0 ? Number((storeLatencySumMs / storeOpCount).toFixed(1)) : 4.2,
        payloadBytesEstimate,
        onlinePlatforms: getOnlinePlatformsSnapshot(),
        connectedDevices: getConnectedDevicesSnapshot(),
      };
    });
  }

  if (persistPath && fs.existsSync(persistPath)) {
    try {
      const raw = fs.readFileSync(persistPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedSnapshot>;
      if (typeof parsed.version === 'number' && Number.isFinite(parsed.version)) {
        version = parsed.version;
      }
      if (typeof parsed.updatedAtIso === 'string') {
        updatedAtIso = parsed.updatedAtIso;
      }
      if (parsed.keys && typeof parsed.keys === 'object') {
        for (const [k, entry] of Object.entries(parsed.keys)) {
          if (
            ALLOWED_SYNC_KEYS.has(k) &&
            entry &&
            typeof entry.value === 'string' &&
            typeof entry.updatedAtMs === 'number'
          ) {
            keys[k] = { value: entry.value, updatedAtMs: entry.updatedAtMs };
          }
        }
      }
    } catch {
      // Ignore corrupt snapshot on boot and start clean
    }
  }

  const persistSnapshot = () => {
    if (!persistPath) return;
    try {
      const payload: PersistedSnapshot = { version, updatedAtIso, keys };
      fs.writeFileSync(persistPath, JSON.stringify(payload), 'utf8');
    } catch {
      // Non-fatal on read-only or ephemeral filesystems
    }
  };

  const broadcastUpdate = (changedKeys: Record<string, SyncedKeyEntry>) => {
    if (sseClients.size === 0) return;
    const data = JSON.stringify({ serverBootId, version, updatedAtIso, keys: changedKeys });
    const frame = `event: state_update\ndata: ${data}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(frame);
      } catch {
        sseClients.delete(client);
        sseClientMeta.delete(client);
      }
    }
  };

  const getDeletedCalloutIdSet = (incomingRaw?: unknown): Set<string> => {
    const out = new Set<string>();
    for (const candidate of [
      keys.worklife_deleted_callout_ids_v1?.value,
      typeof incomingRaw === 'string' ? incomingRaw : undefined,
    ]) {
      if (!candidate) continue;
      try {
        const parsed = JSON.parse(candidate) as unknown;
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string' && id) out.add(id);
          }
        }
      } catch {
        // Ignore corrupt JSON
      }
    }
    return out;
  };

  router.get('/', (req: Request, res: Response) => {
    const startMs = performance.now();
    totalReads += 1;
    recordActiveClient(req);
    const sinceRaw = req.query.sinceVersion;
    const reqBootId = typeof req.query.bootId === 'string' ? req.query.bootId : '';
    const sinceVersion = typeof sinceRaw === 'string' ? Number(sinceRaw) : NaN;
    const bootMatches = !reqBootId || reqBootId === serverBootId;
    if (bootMatches && Number.isFinite(sinceVersion) && sinceVersion === version) {
      unchangedHits += 1;
      recordStoreOp(performance.now() - startMs);
      res.json({
        apiVersion: 'v1',
        serverBootId,
        version,
        updatedAtIso,
        unchanged: true,
        keys: {},
      });
      return;
    }

    recordStoreOp(performance.now() - startMs);
    res.json({
      apiVersion: 'v1',
      serverBootId,
      version,
      updatedAtIso,
      unchanged: false,
      keys,
    });
  });

  router.post('/', (req: Request, res: Response) => {
    const expectedWriteToken = (process.env.WORKLIFE_SYNC_WRITE_TOKEN || '').trim();
    if (expectedWriteToken) {
      const suppliedToken = (req.header('X-WorkLife-Sync-Token') || '').trim();
      if (!suppliedToken || suppliedToken !== expectedWriteToken) {
        res.status(401).json({
          error: 'UNAUTHORIZED_SYNC_WRITE',
          message: 'Valid X-WorkLife-Sync-Token header is required.',
        });
        return;
      }
    }
    const startMs = performance.now();
    totalWrites += 1;
    recordActiveClient(req);
    const incoming = req.body?.keys;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      res.status(400).json({
        error: 'INVALID_STATE_PAYLOAD',
        message: 'keys object is required.',
      });
      return;
    }

    const acceptedKeys: Record<string, SyncedKeyEntry> = {};
    const nowMs = Date.now();
    const sanctionsRaw =
      (incoming as Record<string, { value?: unknown }>).worklife_user_sanctions_v1?.value;
    const deletedUids = getDeletedUidSetFromSanctions(
      typeof sanctionsRaw === 'string' ? sanctionsRaw : keys.worklife_user_sanctions_v1?.value
    );
    const deletedCalloutIds = getDeletedCalloutIdSet(
      (incoming as Record<string, { value?: unknown }>).worklife_deleted_callout_ids_v1?.value
    );

    for (const [key, rawEntry] of Object.entries(incoming as Record<string, unknown>)) {
      if (!ALLOWED_SYNC_KEYS.has(key)) continue;
      if (!rawEntry || typeof rawEntry !== 'object') continue;
      const entryObj = rawEntry as { value?: unknown; updatedAtMs?: unknown };
      if (typeof entryObj.value !== 'string') continue;

      const incomingTs =
        typeof entryObj.updatedAtMs === 'number' && Number.isFinite(entryObj.updatedAtMs)
          ? entryObj.updatedAtMs
          : nowMs;
      const existing = keys[key];
      const isCrdt = CRDT_MERGED_KEYS.has(key);

      if (!isCrdt && existing && incomingTs < existing.updatedAtMs) {
        continue;
      }

      let safeValue = entryObj.value;
      if (key === 'worklife_jobs_v3' || key === 'worklife_persistent_completed_jobs_v1') {
        safeValue = mergePreservingCompletedJobs(existing?.value, entryObj.value);
      } else if (key === 'worklife_qr_v4') {
        safeValue = mergeRelayEnvelopeJson(existing?.value, entryObj.value, deletedUids);
      } else if (key === 'worklife_user_directory_v1') {
        safeValue = mergeUserDirectoryJson(existing?.value, entryObj.value, deletedUids);
      } else if (key === 'worklife_online_presence_v1') {
        safeValue = mergeOnlinePresenceJson(existing?.value, entryObj.value, deletedUids);
      } else if (key === 'worklife_market_orders_v1') {
        safeValue = mergeMarketOrdersJson(existing?.value, entryObj.value);
      } else if (key === 'worklife_market_custom_stores_v1') {
        safeValue = mergeMarketCustomStoresJson(existing?.value, entryObj.value);
      } else if (key === 'worklife_courier_callouts_v1') {
        safeValue = mergeCourierCalloutsJson(existing?.value, entryObj.value, deletedCalloutIds);
      } else if (key === 'worklife_audit_ledger_v3') {
        safeValue = mergeAuditLedgerJson(existing?.value, entryObj.value);
      } else if (
        key === 'worklife_used_8digit_id_codes_v1' ||
        key === 'worklife_deleted_job_ids_v1' ||
        key === 'worklife_deleted_callout_ids_v1'
      ) {
        safeValue = mergeStringArrayUnionJson(existing?.value, entryObj.value);
      }

      if (isCrdt && existing && safeValue === existing.value) {
        continue;
      }

      const nextEntry: SyncedKeyEntry = {
        value: safeValue,
        updatedAtMs: existing ? Math.max(existing.updatedAtMs + 1, incomingTs, nowMs) : Math.max(incomingTs, nowMs),
      };
      keys[key] = nextEntry;
      acceptedKeys[key] = nextEntry;
    }

    if (acceptedKeys.worklife_user_sanctions_v1 && deletedUids.size > 0) {
      if (keys.worklife_user_directory_v1 && !acceptedKeys.worklife_user_directory_v1) {
        const prunedDir = mergeUserDirectoryJson(
          keys.worklife_user_directory_v1.value,
          '[]',
          deletedUids
        );
        if (prunedDir !== keys.worklife_user_directory_v1.value) {
          keys.worklife_user_directory_v1 = { value: prunedDir, updatedAtMs: nowMs };
          acceptedKeys.worklife_user_directory_v1 = keys.worklife_user_directory_v1;
        }
      }
      if (keys.worklife_online_presence_v1 && !acceptedKeys.worklife_online_presence_v1) {
        const prunedPresence = mergeOnlinePresenceJson(
          keys.worklife_online_presence_v1.value,
          '{}',
          deletedUids
        );
        if (prunedPresence !== keys.worklife_online_presence_v1.value) {
          keys.worklife_online_presence_v1 = { value: prunedPresence, updatedAtMs: nowMs };
          acceptedKeys.worklife_online_presence_v1 = keys.worklife_online_presence_v1;
        }
      }
    }

    if (acceptedKeys.worklife_deleted_callout_ids_v1 && deletedCalloutIds.size > 0 && keys.worklife_courier_callouts_v1 && !acceptedKeys.worklife_courier_callouts_v1) {
      const prunedCallouts = mergeCourierCalloutsJson(
        keys.worklife_courier_callouts_v1.value,
        '[]',
        deletedCalloutIds
      );
      if (prunedCallouts !== keys.worklife_courier_callouts_v1.value) {
        keys.worklife_courier_callouts_v1 = {
          value: prunedCallouts,
          updatedAtMs: Math.max(keys.worklife_courier_callouts_v1.updatedAtMs + 1, nowMs),
        };
        acceptedKeys.worklife_courier_callouts_v1 = keys.worklife_courier_callouts_v1;
      }
    }

    if (Object.keys(acceptedKeys).length > 0) {
      version += 1;
      updatedAtIso = new Date().toISOString();
      persistSnapshot();
      broadcastUpdate(acceptedKeys);
    }

    recordStoreOp(performance.now() - startMs);
    res.json({
      apiVersion: 'v1',
      serverBootId,
      version,
      updatedAtIso,
      acceptedCount: Object.keys(acceptedKeys).length,
      keys: acceptedKeys,
    });
  });

  router.get('/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const meta = recordActiveClient(req, true);
    sseClients.add(res);
    sseClientMeta.set(res, meta);
    res.write(`event: ready\ndata: ${JSON.stringify({ serverBootId, version, updatedAtIso })}\n\n`);

    const keepAliveTimer = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAliveTimer);
        sseClients.delete(res);
        sseClientMeta.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAliveTimer);
      sseClients.delete(res);
      sseClientMeta.delete(res);
    });
  });

  return router;
}
