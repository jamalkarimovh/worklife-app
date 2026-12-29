import {
  registerStorageWriteListener,
  storageGetString,
  storageSetSilent,
} from '../core/storage.ts';
import {
  detectLocalClientPlatform,
  getLocalClientGeoQuerySuffix,
  getStableClientSessionId,
  recordNetworkTelemetrySample,
  recordSseConnectionState,
  recordSyncCacheEvent,
} from './liveTelemetry.ts';
import { notifyStateChange } from './store/eventBus.ts';
import {
  mergeCourierCalloutsJson,
  mergeMarketCustomStoresJson,
  mergeMarketOrdersJson,
} from './syncCrdt.ts';

export const DEFAULT_CLOUD_API_BASE = 'https://worklife-app.onrender.com';
export const RELAY_ENVELOPE_KEY = 'worklife_qr_v4';

const RELAY_SOURCE_KEYS = new Set<string>([
  'worklife_user_directory_v1',
  'worklife_online_presence_v1',
  'worklife_market_custom_stores_v1',
  'worklife_admin_config_v1',
  'worklife_receipts_invoices_v1',
  'worklife_user_sanctions_v1',
  'worklife_executive_letters_v1',
  'worklife_company_entities_v1',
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
  'worklife_archive_v1',
  'worklife_hr_suite_v1',
  'worklife_security_soc_v1',
]);

export const SYNCED_STORAGE_KEYS = new Set<string>([
  'worklife_jobs_v3',
  'worklife_persistent_inprogress_jobs_v1',
  'worklife_persistent_completed_jobs_v1',
  'worklife_deleted_job_ids_v1',
  'worklife_deleted_callout_ids_v1',
  'worklife_market_orders_v1',
  'worklife_market_blocked_workers_v1',
  'worklife_market_promos_v1',
  'worklife_market_custom_products_v1',
  'worklife_market_custom_stores_v1',
  'worklife_courier_callouts_v1',
  'worklife_courier_qr_registry_v4',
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
  'worklife_qr_v4',
  'worklife_user_directory_v1',
  'worklife_online_presence_v1',
  'worklife_wallet_v1',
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
  'worklife_archive_v1',
  'worklife_hr_suite_v1',
  'worklife_security_soc_v1',
]);

const MANAGEMENT_NAME_SET = new Set(['*admin*', '*superadmin*', 'admin', 'super admin', 'superadmin']);
const MANAGEMENT_EMAIL_SET = new Set(['admin@worklife.az', 'superadmin@worklife.az']);
const CLIENT_CRDT_MERGED_KEYS = new Set<string>([
  'worklife_user_directory_v1',
  'worklife_online_presence_v1',
  'worklife_used_8digit_id_codes_v1',
  'worklife_deleted_job_ids_v1',
  'worklife_deleted_callout_ids_v1',
  'worklife_market_orders_v1',
  'worklife_market_custom_stores_v1',
  'worklife_courier_callouts_v1',
]);

const INSTANT_FLUSH_KEYS = new Set<string>([
  'worklife_staff_exchange_v1',
  'worklife_custom_blueprint_v1',
  'worklife_archive_v1',
  'worklife_hr_suite_v1',
  'worklife_security_soc_v1',
  'worklife_market_orders_v1',
  'worklife_courier_callouts_v1',
  'worklife_deleted_callout_ids_v1',
  'worklife_market_custom_stores_v1',
  'worklife_jobs_v3',
]);

interface DirectorySyncItem {
  uid?: string;
  displayName?: string;
  email?: string;
  avatarUrl?: string;
  accountType?: string;
  accountStatus?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
  lastSeenAtIso?: string;
  [key: string]: unknown;
}

interface PresenceSyncItem {
  uid?: string;
  displayName?: string;
  email?: string;
  avatarUrl?: string;
  accountType?: string;
  online?: boolean;
  lastSeenAtMs?: number;
  [key: string]: unknown;
}

interface RelayEnvelopePayload {
  v: 1;
  updatedAtMs: number;
  users?: DirectorySyncItem[];
  presence?: Record<string, PresenceSyncItem>;
  marketStores?: Array<{ id?: string; ownerUid?: string; [k: string]: unknown }>;
  adminConfig?: Record<string, unknown>;
  receipts?: Array<{ id?: string; [k: string]: unknown }>;
  sanctions?: Array<{ id?: string; active?: boolean; [k: string]: unknown }>;
  letters?: Array<{ id?: string; [k: string]: unknown }>;
  companies?: Array<{ id?: string; [k: string]: unknown }>;
  operators?: Array<{ id?: string; lastActiveIso?: string; [k: string]: unknown }>;
  errors?: Array<{ id?: string; resolved?: boolean; [k: string]: unknown }>;
}

function isClientManagementRecord(item: Partial<DirectorySyncItem & PresenceSyncItem>): boolean {
  const acctType = typeof item.accountType === 'string' ? item.accountType.trim().toLowerCase() : '';
  if (acctType === 'admin' || acctType === 'super_admin') return true;
  const name = typeof item.displayName === 'string' ? item.displayName.trim().toLowerCase() : '';
  if (MANAGEMENT_NAME_SET.has(name)) return true;
  const email = typeof item.email === 'string' ? item.email.trim().toLowerCase() : '';
  if (MANAGEMENT_EMAIL_SET.has(email)) return true;
  const uid = typeof item.uid === 'string' ? item.uid.trim().toLowerCase() : '';
  if (uid === 'usr_admin' || uid === 'usr_super' || uid.startsWith('subadmin_')) return true;
  return false;
}

function getLocalDeletedUserUids(overrideSanctionsJson?: string): Set<string> {
  const deleted = new Set<string>();
  try {
    const raw = overrideSanctionsJson ?? storageGetString('worklife_user_sanctions_v1');
    if (!raw) return deleted;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return deleted;
    for (const s of parsed) {
      if (!s || typeof s !== 'object') continue;
      const rec = s as { active?: unknown; kind?: unknown; targetUid?: unknown };
      if (rec.active === true && rec.kind === 'deleted' && typeof rec.targetUid === 'string') {
        deleted.add(rec.targetUid);
      }
    }
  } catch {
    // Ignore parse errors
  }
  return deleted;
}

function directoryRecencyMs(entry: DirectorySyncItem): number {
  const updated = typeof entry.updatedAtIso === 'string' ? Date.parse(entry.updatedAtIso) : 0;
  const seen = typeof entry.lastSeenAtIso === 'string' ? Date.parse(entry.lastSeenAtIso) : 0;
  return Math.max(Number.isFinite(updated) ? updated : 0, Number.isFinite(seen) ? seen : 0);
}

function mergeClientUserDirectories(
  localRaw: string | null,
  remoteRaw: string,
  deletedUids: Set<string>
): string {
  try {
    const localArr = localRaw ? (JSON.parse(localRaw) as unknown) : [];
    const remoteArr = JSON.parse(remoteRaw) as unknown;
    if (!Array.isArray(remoteArr)) return remoteRaw;

    const byUid = new Map<string, DirectorySyncItem>();
    const absorb = (arr: unknown) => {
      if (!Array.isArray(arr)) return;
      for (const raw of arr) {
        if (!raw || typeof raw !== 'object') continue;
        const entry = raw as DirectorySyncItem;
        const uid = typeof entry.uid === 'string' ? entry.uid.trim() : '';
        if (!uid) continue;
        if (deletedUids.has(uid) || entry.accountStatus === 'deleted' || isClientManagementRecord(entry)) {
          continue;
        }
        const prev = byUid.get(uid);
        if (!prev) {
          byUid.set(uid, entry);
          continue;
        }
        const newer = directoryRecencyMs(entry) >= directoryRecencyMs(prev) ? entry : prev;
        const older = newer === entry ? prev : entry;
        byUid.set(uid, {
          ...older,
          ...newer,
          avatarUrl: newer.avatarUrl || older.avatarUrl,
          createdAtIso:
            older.createdAtIso && newer.createdAtIso
              ? Date.parse(older.createdAtIso) <= Date.parse(newer.createdAtIso)
                ? older.createdAtIso
                : newer.createdAtIso
              : older.createdAtIso || newer.createdAtIso,
          lastSeenAtIso:
            older.lastSeenAtIso && newer.lastSeenAtIso
              ? Date.parse(older.lastSeenAtIso) >= Date.parse(newer.lastSeenAtIso)
                ? older.lastSeenAtIso
                : newer.lastSeenAtIso
              : newer.lastSeenAtIso || older.lastSeenAtIso,
        });
      }
    };

    absorb(localArr);
    absorb(remoteArr);

    return JSON.stringify(
      Array.from(byUid.values())
        .sort((a, b) => directoryRecencyMs(b) - directoryRecencyMs(a))
        .slice(0, 500)
    );
  } catch {
    return remoteRaw;
  }
}

function mergeClientOnlinePresence(
  localRaw: string | null,
  remoteRaw: string,
  deletedUids: Set<string>
): string {
  try {
    const localObj = localRaw ? (JSON.parse(localRaw) as unknown) : {};
    const remoteObj = JSON.parse(remoteRaw) as unknown;
    if (!remoteObj || typeof remoteObj !== 'object' || Array.isArray(remoteObj)) return remoteRaw;

    const merged: Record<string, PresenceSyncItem> = {};
    const absorb = (src: unknown) => {
      if (!src || typeof src !== 'object' || Array.isArray(src)) return;
      for (const [keyUid, raw] of Object.entries(src as Record<string, unknown>)) {
        if (!raw || typeof raw !== 'object') continue;
        const entry = raw as PresenceSyncItem;
        const uid = typeof entry.uid === 'string' && entry.uid.trim() ? entry.uid.trim() : keyUid;
        if (!uid || deletedUids.has(uid) || isClientManagementRecord(entry)) continue;
        const ts = typeof entry.lastSeenAtMs === 'number' && Number.isFinite(entry.lastSeenAtMs)
          ? entry.lastSeenAtMs
          : 0;
        const prevTs =
          merged[uid] && typeof merged[uid].lastSeenAtMs === 'number'
            ? (merged[uid].lastSeenAtMs as number)
            : -1;
        if (!merged[uid] || ts >= prevTs) {
          const prevAvatar = merged[uid]?.avatarUrl;
          merged[uid] = {
            ...entry,
            uid,
            avatarUrl: entry.avatarUrl || prevAvatar,
            lastSeenAtMs: ts,
          };
        }
      }
    };

    absorb(localObj);
    absorb(remoteObj);
    return JSON.stringify(merged);
  } catch {
    return remoteRaw;
  }
}

function mergeClientStringUnion(localRaw: string | null, remoteRaw: string): string {
  try {
    const localArr = localRaw ? (JSON.parse(localRaw) as unknown) : [];
    const remoteArr = JSON.parse(remoteRaw) as unknown;
    if (!Array.isArray(remoteArr)) return remoteRaw;
    const seen = new Set<string>();
    const combined: string[] = [];
    for (const item of [...(Array.isArray(localArr) ? localArr : []), ...remoteArr]) {
      if (typeof item === 'string' && item && !seen.has(item)) {
        seen.add(item);
        combined.push(item);
      }
    }
    return JSON.stringify(combined.slice(0, 1000));
  } catch {
    return remoteRaw;
  }
}

function capAvatarForRelay(avatarUrl?: string): string | undefined {
  if (typeof avatarUrl !== 'string' || !avatarUrl) return undefined;
  return avatarUrl.length <= 12_000 ? avatarUrl : undefined;
}

function safeParseJsonArray<T = { id?: string }>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function safeParseJsonObj(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function mergeByIdUnion<T extends { id?: string }>(
  localArr: T[],
  remoteArr: T[],
  resolveConflict?: (localItem: T, remoteItem: T) => T,
  maxItems = 500
): T[] {
  const byId = new Map<string, T>();
  for (const item of localArr) {
    if (item && typeof item.id === 'string' && item.id) {
      byId.set(item.id, item);
    }
  }
  for (const item of remoteArr) {
    if (!item || typeof item.id !== 'string' || !item.id) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else if (resolveConflict) {
      byId.set(item.id, resolveConflict(prev, item));
    } else {
      byId.set(item.id, { ...prev, ...item });
    }
  }
  return Array.from(byId.values()).slice(0, maxItems);
}

export function buildLocalRelayEnvelope(updatedAtMs = Date.now()): RelayEnvelopePayload {
  const deletedUids = getLocalDeletedUserUids();
  const dirJson = mergeClientUserDirectories(storageGetString('worklife_user_directory_v1'), '[]', deletedUids);
  const presJson = mergeClientOnlinePresence(storageGetString('worklife_online_presence_v1'), '{}', deletedUids);
  const marketStores = safeParseJsonArray<{ id?: string; ownerUid?: string; [k: string]: unknown }>(
    storageGetString('worklife_market_custom_stores_v1')
  );

  const users = safeParseJsonArray<DirectorySyncItem & { id?: string }>(dirJson).map((u) => {
    const cleanAvatar = capAvatarForRelay(u.avatarUrl);
    if (cleanAvatar === u.avatarUrl) return u;
    const copy = { ...u };
    if (cleanAvatar) copy.avatarUrl = cleanAvatar;
    else delete copy.avatarUrl;
    return copy;
  });

  const presenceRaw = safeParseJsonObj(presJson) as Record<string, PresenceSyncItem> | null;
  const presence: Record<string, PresenceSyncItem> = {};
  if (presenceRaw) {
    for (const [k, v] of Object.entries(presenceRaw)) {
      const cleanAvatar = capAvatarForRelay(v.avatarUrl);
      const copy = { ...v };
      if (cleanAvatar) copy.avatarUrl = cleanAvatar;
      else delete copy.avatarUrl;
      presence[k] = copy;
    }
  }

  const adminConfig = safeParseJsonObj(storageGetString('worklife_admin_config_v1')) ?? undefined;
  const receipts = safeParseJsonArray(storageGetString('worklife_receipts_invoices_v1'));
  const sanctions = safeParseJsonArray(storageGetString('worklife_user_sanctions_v1'));
  const letters = safeParseJsonArray(storageGetString('worklife_executive_letters_v1'));
  const companies = safeParseJsonArray(storageGetString('worklife_company_entities_v1'));
  const operators = safeParseJsonArray(storageGetString('worklife_support_operators_v1'));
  const errors = safeParseJsonArray(storageGetString('worklife_system_errors_v1'));

  const payload: RelayEnvelopePayload = { v: 1, updatedAtMs };
  if (users.length > 0) payload.users = users;
  if (Object.keys(presence).length > 0) payload.presence = presence;
  if (marketStores.length > 0) payload.marketStores = marketStores;
  if (adminConfig) payload.adminConfig = adminConfig;
  if (receipts.length > 0) payload.receipts = receipts;
  if (sanctions.length > 0) payload.sanctions = sanctions;
  if (letters.length > 0) payload.letters = letters;
  if (companies.length > 0) payload.companies = companies;
  if (operators.length > 0) payload.operators = operators;
  if (errors.length > 0) payload.errors = errors;
  return payload;
}

function relaySemanticDigest(payload: RelayEnvelopePayload): string {
  const { updatedAtMs: _ignore, ...rest } = payload;
  void _ignore;
  return JSON.stringify(rest);
}

function mergeRelayEnvelopes(
  localEnv: RelayEnvelopePayload,
  remoteRaw: string
): { merged: RelayEnvelopePayload; remoteParsed: RelayEnvelopePayload | null } {
  let remoteParsed: RelayEnvelopePayload | null = null;
  try {
    const parsed = JSON.parse(remoteRaw) as Partial<RelayEnvelopePayload>;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.v === 1) {
      remoteParsed = { v: 1, updatedAtMs: parsed.updatedAtMs || 0, ...parsed };
    }
  } catch {
    return { merged: localEnv, remoteParsed: null };
  }
  if (!remoteParsed) return { merged: localEnv, remoteParsed: null };

  const sanctions = mergeByIdUnion(
    localEnv.sanctions ?? [],
    remoteParsed.sanctions ?? [],
    (l, r) => ({ ...l, ...r, active: l.active === false || r.active === false ? false : Boolean(r.active ?? l.active) })
  );
  const deletedUids = new Set<string>(getLocalDeletedUserUids());
  for (const s of sanctions) {
    if (s.active !== false && s.kind === 'deleted' && typeof s.targetUid === 'string') {
      deletedUids.add(s.targetUid);
    }
  }

  const usersJson = mergeClientUserDirectories(
    JSON.stringify(localEnv.users ?? []),
    JSON.stringify(remoteParsed.users ?? []),
    deletedUids
  );
  const presJson = mergeClientOnlinePresence(
    JSON.stringify(localEnv.presence ?? {}),
    JSON.stringify(remoteParsed.presence ?? {}),
    deletedUids
  );
  const users = safeParseJsonArray<DirectorySyncItem>(usersJson);
  const presence = (safeParseJsonObj(presJson) as Record<string, PresenceSyncItem>) ?? {};
  const marketStoresJson = mergeMarketCustomStoresJson(
    JSON.stringify(localEnv.marketStores ?? []),
    JSON.stringify(remoteParsed.marketStores ?? [])
  );
  const marketStores = safeParseJsonArray<{ id?: string; ownerUid?: string; [k: string]: unknown }>(
    marketStoresJson
  );

  const localAdmin = localEnv.adminConfig;
  const remoteAdmin = remoteParsed.adminConfig;
  let adminConfig = localAdmin ?? remoteAdmin;
  if (localAdmin && remoteAdmin) {
    const tLocal = Date.parse(String(localAdmin.updatedAtIso || '')) || 0;
    const tRemote = Date.parse(String(remoteAdmin.updatedAtIso || '')) || 0;
    adminConfig = tRemote >= tLocal ? remoteAdmin : localAdmin;
  }

  const receipts = mergeByIdUnion(localEnv.receipts ?? [], remoteParsed.receipts ?? []);
  const letters = mergeByIdUnion(localEnv.letters ?? [], remoteParsed.letters ?? []);
  const companies = mergeByIdUnion(localEnv.companies ?? [], remoteParsed.companies ?? []);
  const operators = mergeByIdUnion(localEnv.operators ?? [], remoteParsed.operators ?? []);
  const errors = mergeByIdUnion(
    localEnv.errors ?? [],
    remoteParsed.errors ?? [],
    (l, r) => ({ ...l, ...r, resolved: Boolean(l.resolved || r.resolved) }),
    120
  );

  const merged: RelayEnvelopePayload = {
    v: 1,
    updatedAtMs: Math.max(localEnv.updatedAtMs || 0, remoteParsed.updatedAtMs || 0),
  };
  if (users.length > 0) merged.users = users;
  if (Object.keys(presence).length > 0) merged.presence = presence;
  if (marketStores.length > 0) merged.marketStores = marketStores;
  if (adminConfig) merged.adminConfig = adminConfig;
  if (receipts.length > 0) merged.receipts = receipts;
  if (sanctions.length > 0) merged.sanctions = sanctions;
  if (letters.length > 0) merged.letters = letters;
  if (companies.length > 0) merged.companies = companies;
  if (operators.length > 0) merged.operators = operators;
  if (errors.length > 0) merged.errors = errors;

  return { merged, remoteParsed };
}

function recordNetworkSyncFailureError(): void {
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const raw = storageGetString('worklife_system_errors_v1');
    const existing = safeParseJsonArray<{ id?: string; title?: string; resolved?: boolean }>(raw);
    if (existing.some((e) => !e.resolved && e.title === 'Server sinxronizasiya gecikməsi')) return;
    const entry = {
      id: `syserr_sync_${Date.now()}`,
      source: 'network',
      severity: 'warning',
      title: 'Server sinxronizasiya gecikməsi',
      details: 'Bulud serveri ilə real vaxt əlaqəsi müvəqqəti kəsildi; növbəti cəhddə avtomatik bərpa olunacaq.',
      createdAtIso: new Date().toISOString(),
      resolved: false,
    };
    storageSetSilent('worklife_system_errors_v1', JSON.stringify([entry, ...existing].slice(0, 120)));
    notifyStateChange();
  } catch {
    // Ignore storage unavailable
  }
}

function clearNetworkSyncFailureError(): void {
  try {
    const raw = storageGetString('worklife_system_errors_v1');
    if (!raw) return;
    const existing = safeParseJsonArray<{ id?: string; title?: string; resolved?: boolean }>(raw);
    const hasOpen = existing.some(
      (e) => !e.resolved && e.title === 'Server sinxronizasiya gecikməsi'
    );
    if (!hasOpen) return;
    const nowIso = new Date().toISOString();
    const updated = existing.map((e) =>
      !e.resolved && e.title === 'Server sinxronizasiya gecikməsi'
        ? { ...e, resolved: true, resolvedByUid: 'auto_sync', resolvedAtIso: nowIso }
        : e
    );
    storageSetSilent('worklife_system_errors_v1', JSON.stringify(updated));
    notifyStateChange();
  } catch {
    // Ignore
  }
}

const LEGACY_DEMO_RECORD_PATTERN =
  /(demo_|seed_|mock_|elvin\s*m[əe]mm[əe]dov|elvin\s*usta|r[əe][şs]ad\s*kuryer|kamran\s*i[şs]sahibi|dm_elvin_usta|worklife\s+gmail\s+i[sş]tifad[əe][çc]i|99-wl-777|10-wl-204|99-wl-206|\+994\s*55\s*440\s*88\s*99|hbhhhjjhhjs)/i;

export function sanitizeLegacyDemoArrayJson(rawValue: string): string {
  try {
    const parsed = JSON.parse(rawValue) as unknown;
    if (!Array.isArray(parsed)) return rawValue;
    const filtered = parsed.filter((item) => {
      if (!item || typeof item !== 'object') return false;
      const serialized = JSON.stringify(item);
      return !LEGACY_DEMO_RECORD_PATTERN.test(serialized);
    });
    return JSON.stringify(filtered);
  } catch {
    return rawValue;
  }
}

function getLocalDeletedJobIds(): Set<string> {
  try {
    const raw = storageGetString('worklife_deleted_job_ids_v1');
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

function sanitizeRemoteSyncedValue(key: string, rawValue: string): string {
  if (
    key !== 'worklife_jobs_v3' &&
    key !== 'worklife_persistent_inprogress_jobs_v1' &&
    key !== 'worklife_persistent_completed_jobs_v1' &&
    key !== 'worklife_market_orders_v1' &&
    key !== 'worklife_courier_callouts_v1' &&
    key !== 'worklife_personal_messages_v4' &&
    key !== 'worklife_market_promos_v1'
  ) {
    return rawValue;
  }
  const withoutLegacy = sanitizeLegacyDemoArrayJson(rawValue);
  if (key === 'worklife_jobs_v3' || key === 'worklife_persistent_inprogress_jobs_v1') {
    try {
      const parsed = JSON.parse(withoutLegacy) as unknown;
      if (!Array.isArray(parsed)) return withoutLegacy;
      const deletedIds = getLocalDeletedJobIds();
      const activeOnly = parsed.filter((item) => {
        if (!item || typeof item !== 'object') return false;
        const rec = item as { id?: string; status?: string };
        if (rec.status === 'completed') return true;
        if (rec.status === 'cancelled') return false;
        if (rec.id && deletedIds.has(rec.id)) return false;
        return true;
      });
      return JSON.stringify(activeOnly);
    } catch {
      return withoutLegacy;
    }
  }
  return withoutLegacy;
}

interface RemoteKeyEntry {
  value: string;
  updatedAtMs: number;
}

interface RemoteStatePayload {
  serverBootId?: string;
  version?: number;
  unchanged?: boolean;
  keys?: Record<string, RemoteKeyEntry>;
}

/**
 * Resolves the backend base URL for both web (same-origin) and native Android/iOS APKs.
 */
export function getCloudApiBaseUrl(): string {
  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL).trim()
      : '';
  if (envBase) return envBase.replace(/\/+$/, '');

  if (typeof window !== 'undefined') {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
      .Capacitor;
    const hasNativeBridge = Boolean(
      (window as unknown as { WorkLifeNativeBridge?: unknown }).WorkLifeNativeBridge
    );
    const isNative = Boolean(cap?.isNativePlatform?.()) || hasNativeBridge;
    const protocol = window.location?.protocol || '';
    const host = window.location?.hostname || '';
    if (isNative || protocol === 'capacitor:' || protocol === 'file:' || host === 'worklife.local') {
      return DEFAULT_CLOUD_API_BASE;
    }
  }
  return '';
}

export interface StartCloudSyncOptions {
  baseUrl?: string;
  forceInTest?: boolean;
  pollIntervalMs?: number;
}

/**
 * Starts real-time cross-device synchronization across separate phones and browser sessions.
 */
export function startCloudSync(options: StartCloudSyncOptions = {}): () => void {
  if (typeof window === 'undefined') return () => {};
  const isTestMode =
    typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
  if (isTestMode && !options.forceInTest) {
    return () => {};
  }

  const baseUrl = (options.baseUrl ?? getCloudApiBaseUrl()).replace(/\/+$/, '');
  const stateEndpoint = `${baseUrl}/api/v1/state`;
  const streamEndpoint = `${baseUrl}/api/v1/state/stream`;

  let stopped = false;
  let knownVersion = 0;
  let knownBootId = '';
  let consecutiveNetworkFailures = 0;
  let sseReconnectAttempt = 0;
  let lastPushedRelayDigest = '';
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let sseReconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let eventSource: EventSource | null = null;

  const localUpdatedAt = new Map<string, number>();
  const pendingPushKeys = new Map<string, RemoteKeyEntry>();

  const queueRelayEnvelope = (now = Date.now()) => {
    const env = buildLocalRelayEnvelope(now);
    const digest = relaySemanticDigest(env);
    if (!digest || digest === '{"v":1}') return;
    lastPushedRelayDigest = digest;
    localUpdatedAt.set(RELAY_ENVELOPE_KEY, now);
    pendingPushKeys.set(RELAY_ENVELOPE_KEY, {
      value: JSON.stringify(env),
      updatedAtMs: now,
    });
  };

  const getLocalDeletedCalloutIds = (overrideJson?: string): Set<string> => {
    const out = new Set<string>();
    try {
      const raw = overrideJson ?? storageGetString('worklife_deleted_callout_ids_v1');
      if (!raw) return out;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (typeof id === 'string' && id) out.add(id);
        }
      }
    } catch {
      // Ignore parse errors
    }
    return out;
  };

  const applyRemoteKeys = (remoteKeys: Record<string, RemoteKeyEntry> | undefined) => {
    if (!remoteKeys || typeof remoteKeys !== 'object') return;
    let changed = false;
    const sanctionsOverride =
      typeof remoteKeys.worklife_user_sanctions_v1?.value === 'string'
        ? remoteKeys.worklife_user_sanctions_v1.value
        : undefined;
    const deletedUids = getLocalDeletedUserUids(sanctionsOverride);
    const deletedCalloutIds = getLocalDeletedCalloutIds(
      typeof remoteKeys.worklife_deleted_callout_ids_v1?.value === 'string'
        ? remoteKeys.worklife_deleted_callout_ids_v1.value
        : undefined
    );

    for (const [key, entry] of Object.entries(remoteKeys)) {
      if (!SYNCED_STORAGE_KEYS.has(key)) continue;
      if (!entry || typeof entry.value !== 'string') continue;

      if (key === RELAY_ENVELOPE_KEY) {
        const localEnv = buildLocalRelayEnvelope(Date.now());
        const { merged, remoteParsed } = mergeRelayEnvelopes(localEnv, entry.value);
        if (!remoteParsed) continue;

        const syncSlice = (storageKey: string, nextObj: unknown) => {
          if (nextObj === undefined) return;
          const nextJson = JSON.stringify(nextObj);
          const cur = storageGetString(storageKey);
          if (cur !== nextJson) {
            storageSetSilent(storageKey, nextJson);
            changed = true;
          }
        };

        if (merged.users) syncSlice('worklife_user_directory_v1', merged.users);
        if (merged.presence) syncSlice('worklife_online_presence_v1', merged.presence);
        if (merged.marketStores) syncSlice('worklife_market_custom_stores_v1', merged.marketStores);
        if (merged.adminConfig) syncSlice('worklife_admin_config_v1', merged.adminConfig);
        if (merged.receipts) syncSlice('worklife_receipts_invoices_v1', merged.receipts);
        if (merged.sanctions) syncSlice('worklife_user_sanctions_v1', merged.sanctions);
        if (merged.letters) syncSlice('worklife_executive_letters_v1', merged.letters);
        if (merged.companies) syncSlice('worklife_company_entities_v1', merged.companies);
        if (merged.operators) syncSlice('worklife_support_operators_v1', merged.operators);
        if (merged.errors) syncSlice('worklife_system_errors_v1', merged.errors);

        const mergedDigest = relaySemanticDigest(merged);
        const remoteDigest = relaySemanticDigest(remoteParsed);
        if (mergedDigest !== remoteDigest && mergedDigest !== lastPushedRelayDigest) {
          const now = Date.now();
          lastPushedRelayDigest = mergedDigest;
          localUpdatedAt.set(RELAY_ENVELOPE_KEY, now);
          pendingPushKeys.set(RELAY_ENVELOPE_KEY, {
            value: JSON.stringify(merged),
            updatedAtMs: now,
          });
          scheduleFlush();
        }
        continue;
      }

      const isCrdt = CLIENT_CRDT_MERGED_KEYS.has(key);
      const localTs = localUpdatedAt.get(key) ?? 0;
      if (!isCrdt && entry.updatedAtMs < localTs) continue;

      const currentLocal = storageGetString(key);
      let nextValue = sanitizeRemoteSyncedValue(key, entry.value);
      if (key === 'worklife_user_directory_v1') {
        nextValue = mergeClientUserDirectories(currentLocal, entry.value, deletedUids);
      } else if (key === 'worklife_online_presence_v1') {
        nextValue = mergeClientOnlinePresence(currentLocal, entry.value, deletedUids);
      } else if (key === 'worklife_market_orders_v1') {
        nextValue = mergeMarketOrdersJson(currentLocal, nextValue);
      } else if (key === 'worklife_market_custom_stores_v1') {
        nextValue = mergeMarketCustomStoresJson(currentLocal, nextValue);
      } else if (key === 'worklife_courier_callouts_v1') {
        nextValue = mergeCourierCalloutsJson(currentLocal, nextValue, deletedCalloutIds);
      } else if (
        key === 'worklife_used_8digit_id_codes_v1' ||
        key === 'worklife_deleted_job_ids_v1' ||
        key === 'worklife_deleted_callout_ids_v1'
      ) {
        nextValue = mergeClientStringUnion(currentLocal, entry.value);
      }

      if (currentLocal !== nextValue) {
        storageSetSilent(key, nextValue);
        changed = true;
      }

      if (isCrdt && nextValue !== entry.value) {
        // Local device holds extra directory/presence records missing on server -> merge-back without echo
        const now = Date.now();
        localUpdatedAt.set(key, now);
        pendingPushKeys.set(key, { value: nextValue, updatedAtMs: now });
        scheduleFlush();
      } else {
        localUpdatedAt.set(key, Math.max(localTs, entry.updatedAtMs));
      }
    }

    if (changed) {
      notifyStateChange();
    }
  };

  const flushPendingPush = async () => {
    if (stopped || pendingPushKeys.size === 0) return;
    const batch: Record<string, RemoteKeyEntry> = {};
    for (const [k, v] of pendingPushKeys.entries()) {
      batch[k] = v;
    }
    pendingPushKeys.clear();
    const payloadBody = JSON.stringify({ keys: batch });
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    try {
      const res = await fetch(stateEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payloadBody,
      });
      const elapsedMs = Math.max(
        1,
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs
      );
      const rawText = await res.text();
      recordNetworkTelemetrySample({
        method: 'POST',
        path: '/api/v1/state',
        status: res.status,
        latencyMs: elapsedMs,
        bytesSent: payloadBody.length,
        bytesReceived: rawText.length,
        source: 'API Gateway',
      });
      if (res.ok) {
        consecutiveNetworkFailures = 0;
        clearNetworkSyncFailureError();
        const json = (rawText ? JSON.parse(rawText) : {}) as {
          serverBootId?: string;
          version?: number;
          keys?: Record<string, RemoteKeyEntry>;
        };
        if (json.serverBootId) knownBootId = json.serverBootId;
        if (typeof json.version === 'number' && json.version > knownVersion) {
          knownVersion = json.version;
        }
        if (json.keys) {
          applyRemoteKeys(json.keys);
        }
      } else {
        if (res.status >= 500) {
          consecutiveNetworkFailures += 1;
          if (consecutiveNetworkFailures >= 3) recordNetworkSyncFailureError();
        }
        // Re-queue failed keys for retry on next write/poll
        for (const [k, v] of Object.entries(batch)) {
          if (!pendingPushKeys.has(k)) pendingPushKeys.set(k, v);
        }
      }
    } catch {
      const elapsedMs = Math.max(
        1,
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs
      );
      recordNetworkTelemetrySample({
        method: 'POST',
        path: '/api/v1/state',
        status: 0,
        latencyMs: elapsedMs,
        bytesSent: payloadBody.length,
        source: 'Şəbəkə',
      });
      consecutiveNetworkFailures += 1;
      if (consecutiveNetworkFailures >= 3) recordNetworkSyncFailureError();
      for (const [k, v] of Object.entries(batch)) {
        if (!pendingPushKeys.has(k)) pendingPushKeys.set(k, v);
      }
    }
  };

  const scheduleFlush = (immediate = false) => {
    if (stopped) return;
    if (immediate) {
      if (flushTimer !== null) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      flushTimer = setTimeout(() => {
        flushTimer = null;
        void flushPendingPush();
      }, 0);
      return;
    }
    if (flushTimer !== null) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      void flushPendingPush();
    }, 60);
  };

  const pullLatestState = async (isInitialHydration = false) => {
    if (stopped) return;
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const qs = new URLSearchParams();
      qs.set('platform', detectLocalClientPlatform());
      qs.set('clientId', getStableClientSessionId());
      if (!isInitialHydration && knownVersion > 0) {
        qs.set('sinceVersion', String(knownVersion));
        if (knownBootId) qs.set('bootId', knownBootId);
      }
      const query = `${qs.toString() ? `?${qs.toString()}` : ''}${getLocalClientGeoQuerySuffix()}`;
      const res = await fetch(`${stateEndpoint}${query}`);
      const elapsedMs = Math.max(
        1,
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs
      );
      const rawText = await res.text();
      recordNetworkTelemetrySample({
        method: 'GET',
        path: '/api/v1/state',
        status: res.status,
        latencyMs: elapsedMs,
        bytesReceived: rawText.length,
        source: 'API Gateway',
      });
      if (!res.ok) {
        if (res.status >= 500) {
          consecutiveNetworkFailures += 1;
          if (consecutiveNetworkFailures >= 3) recordNetworkSyncFailureError();
        }
        return;
      }
      consecutiveNetworkFailures = 0;
      clearNetworkSyncFailureError();
      const data = (rawText ? JSON.parse(rawText) : {}) as RemoteStatePayload;
      if (data.serverBootId && knownBootId && data.serverBootId !== knownBootId) {
        // Server rebooted — reset version cursor so we never get stuck on stale version
        knownVersion = typeof data.version === 'number' ? data.version : 0;
      } else if (typeof data.version === 'number') {
        knownVersion =
          data.version < knownVersion && !data.unchanged
            ? data.version
            : Math.max(knownVersion, data.version);
      }
      if (data.serverBootId) {
        knownBootId = data.serverBootId;
      }
      recordSyncCacheEvent(Boolean(data.unchanged), elapsedMs, data.version);
      if (!data.unchanged && data.keys) {
        applyRemoteKeys(data.keys);
      }

      if (isInitialHydration) {
        const seedBatch: Record<string, RemoteKeyEntry> = {};
        const now = Date.now();
        const serverZero = (data.version ?? 0) === 0;
        const deletedUids = getLocalDeletedUserUids();

        for (const key of SYNCED_STORAGE_KEYS) {
          if (key === RELAY_ENVELOPE_KEY) continue;
          const isAlwaysMerge =
            key === 'worklife_user_directory_v1' || key === 'worklife_online_presence_v1';
          if (!serverZero && !isAlwaysMerge) continue;

          const existing = storageGetString(key);
          if (!existing || existing === '[]' || existing === '{}') continue;

          const serverEntry = data.keys?.[key];
          if (isAlwaysMerge) {
            const sanitizedLocal =
              key === 'worklife_user_directory_v1'
                ? mergeClientUserDirectories(existing, '[]', deletedUids)
                : mergeClientOnlinePresence(existing, '{}', deletedUids);
            if (!serverEntry && sanitizedLocal !== '[]' && sanitizedLocal !== '{}') {
              seedBatch[key] = { value: sanitizedLocal, updatedAtMs: now };
              localUpdatedAt.set(key, now);
            }
          } else if (!serverEntry) {
            seedBatch[key] = { value: existing, updatedAtMs: now };
            localUpdatedAt.set(key, now);
          }
        }
        if (Object.keys(seedBatch).length > 0) {
          for (const [k, v] of Object.entries(seedBatch)) {
            pendingPushKeys.set(k, v);
          }
        }
        // Always ensure relay envelope on server reflects local directory/presence/config/receipts
        const localEnv = buildLocalRelayEnvelope(now);
        const localDigest = relaySemanticDigest(localEnv);
        const remoteRelayRaw = data.keys?.[RELAY_ENVELOPE_KEY]?.value;
        const remoteRelayParsed = remoteRelayRaw
          ? mergeRelayEnvelopes(localEnv, remoteRelayRaw).remoteParsed
          : null;
        const remoteDigest = remoteRelayParsed ? relaySemanticDigest(remoteRelayParsed) : '';
        if (localDigest !== '{"v":1}' && localDigest !== remoteDigest) {
          queueRelayEnvelope(now);
        }
        if (pendingPushKeys.size > 0) {
          scheduleFlush();
        }
      }
    } catch {
      consecutiveNetworkFailures += 1;
      if (consecutiveNetworkFailures >= 3) recordNetworkSyncFailureError();
      recordNetworkTelemetrySample({
        method: 'GET',
        path: '/api/v1/state',
        status: 0,
        latencyMs: Math.max(
          1,
          (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs
        ),
        source: 'Şəbəkə',
      });
    }
  };

  const scheduleSseReconnect = () => {
    if (stopped || sseReconnectTimer !== null) return;
    const delays = [1000, 2000, 5000];
    const delayMs = delays[Math.min(sseReconnectAttempt, delays.length - 1)];
    sseReconnectAttempt += 1;
    sseReconnectTimer = setTimeout(() => {
      sseReconnectTimer = null;
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
      connectStream();
      void pullLatestState(false);
    }, delayMs);
  };

  const connectStream = () => {
    if (stopped || typeof EventSource === 'undefined') return;
    try {
      const streamSep = streamEndpoint.includes('?') ? '&' : '?';
      const streamUrlWithClient = `${streamEndpoint}${streamSep}platform=${encodeURIComponent(detectLocalClientPlatform())}&clientId=${encodeURIComponent(getStableClientSessionId())}${getLocalClientGeoQuerySuffix()}`;
      eventSource = new EventSource(streamUrlWithClient);
      eventSource.addEventListener('ready', (ev) => {
        try {
          sseReconnectAttempt = 0;
          const parsed = JSON.parse((ev as MessageEvent).data) as {
            serverBootId?: string;
            version?: number;
          };
          const bootChanged = Boolean(parsed.serverBootId && knownBootId && parsed.serverBootId !== knownBootId);
          if (parsed.serverBootId) knownBootId = parsed.serverBootId;
          recordSseConnectionState(true, parsed.version, `Canlı SSE axını qoşuldu (v${parsed.version ?? knownVersion})`);
          if (bootChanged || (typeof parsed.version === 'number' && parsed.version !== knownVersion)) {
            void pullLatestState(false);
          }
        } catch {
          // Ignore malformed ready frame
        }
      });
      eventSource.addEventListener('state_update', (ev) => {
        try {
          sseReconnectAttempt = 0;
          const parsed = JSON.parse((ev as MessageEvent).data) as RemoteStatePayload;
          if (parsed.serverBootId) knownBootId = parsed.serverBootId;
          if (typeof parsed.version === 'number') {
            knownVersion = Math.max(knownVersion, parsed.version);
          }
          recordSseConnectionState(true, knownVersion, `Real-zamanlı yeniləmə alındı (v${knownVersion})`);
          applyRemoteKeys(parsed.keys);
        } catch {
          // Ignore malformed SSE payload
        }
      });
      eventSource.onerror = () => {
        recordSseConnectionState(false, knownVersion);
        scheduleSseReconnect();
      };
    } catch {
      scheduleSseReconnect();
    }
  };

  const unsubscribeWrite = registerStorageWriteListener((key, serialized) => {
    if (!SYNCED_STORAGE_KEYS.has(key)) return;
    const now = Date.now();
    localUpdatedAt.set(key, now);
    pendingPushKeys.set(key, { value: serialized, updatedAtMs: now });
    if (RELAY_SOURCE_KEYS.has(key)) {
      queueRelayEnvelope(now);
    }
    scheduleFlush(INSTANT_FLUSH_KEYS.has(key));
  });

  const handleResume = () => {
    if (document.visibilityState === 'visible') {
      void pullLatestState(false);
      if (pendingPushKeys.size > 0) scheduleFlush();
    }
  };
  const handleOnline = () => {
    void pullLatestState(false);
    if (pendingPushKeys.size > 0) scheduleFlush();
  };

  window.addEventListener('visibilitychange', handleResume);
  window.addEventListener('online', handleOnline);

  void pullLatestState(true);
  connectStream();

  const intervalMs = options.pollIntervalMs ?? 1500;
  pollTimer = setInterval(() => {
    if (pendingPushKeys.size > 0) {
      void flushPendingPush();
    }
    // Always do lightweight version check in addition to SSE so Android WebViews never miss updates
    void pullLatestState(false);
  }, intervalMs);

  const triggerNow = async () => {
    await flushPendingPush();
    await pullLatestState(false);
    notifyStateChange();
  };
  activeManualRefreshHook = triggerNow;

  return () => {
    stopped = true;
    if (activeManualRefreshHook === triggerNow) {
      activeManualRefreshHook = null;
    }
    unsubscribeWrite();
    window.removeEventListener('visibilitychange', handleResume);
    window.removeEventListener('online', handleOnline);
    if (flushTimer !== null) clearTimeout(flushTimer);
    if (pollTimer !== null) clearInterval(pollTimer);
    if (sseReconnectTimer !== null) clearTimeout(sseReconnectTimer);
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  };
}

let activeManualRefreshHook: (() => Promise<void>) | null = null;

export async function triggerManualCloudRefresh(): Promise<void> {
  if (activeManualRefreshHook) {
    await activeManualRefreshHook();
  } else {
    notifyStateChange();
  }
}
