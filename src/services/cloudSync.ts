import {
  registerStorageWriteListener,
  storageGetString,
  storageSetSilent,
} from '../core/storage.ts';
import { notifyStateChange } from './store/eventBus.ts';

export const DEFAULT_CLOUD_API_BASE = 'https://worklife-app.onrender.com';

export const SYNCED_STORAGE_KEYS = new Set<string>([
  'worklife_jobs_v3',
  'worklife_persistent_inprogress_jobs_v1',
  'worklife_market_orders_v1',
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
  'worklife_wallet_v1',
  'worklife_cargo_fleet_config_v4',
  'worklife_used_8digit_id_codes_v1',
  'worklife_qr_v4',
]);

interface RemoteKeyEntry {
  value: string;
  updatedAtMs: number;
}

interface RemoteStatePayload {
  version?: number;
  unchanged?: boolean;
  keys?: Record<string, RemoteKeyEntry>;
}

/**
 * Resolves the backend base URL for both web (same-origin) and Capacitor Android/iOS APKs.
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
    const isNative = Boolean(cap?.isNativePlatform?.());
    const protocol = window.location?.protocol || '';
    if (isNative || protocol === 'capacitor:' || protocol === 'file:') {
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
  let sseConnected = false;
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let eventSource: EventSource | null = null;

  const localUpdatedAt = new Map<string, number>();
  const pendingPushKeys = new Map<string, RemoteKeyEntry>();

  const applyRemoteKeys = (remoteKeys: Record<string, RemoteKeyEntry> | undefined) => {
    if (!remoteKeys || typeof remoteKeys !== 'object') return;
    let changed = false;

    for (const [key, entry] of Object.entries(remoteKeys)) {
      if (!SYNCED_STORAGE_KEYS.has(key)) continue;
      if (!entry || typeof entry.value !== 'string') continue;

      const localTs = localUpdatedAt.get(key) ?? 0;
      if (entry.updatedAtMs < localTs) continue;

      const currentLocal = storageGetString(key);
      if (currentLocal !== entry.value) {
        storageSetSilent(key, entry.value);
        changed = true;
      }
      localUpdatedAt.set(key, entry.updatedAtMs);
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

    try {
      const res = await fetch(stateEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keys: batch }),
      });
      if (res.ok) {
        const json = (await res.json()) as { version?: number };
        if (typeof json.version === 'number' && json.version > knownVersion) {
          knownVersion = json.version;
        }
      } else {
        // Re-queue failed keys for retry on next write/poll
        for (const [k, v] of Object.entries(batch)) {
          if (!pendingPushKeys.has(k)) pendingPushKeys.set(k, v);
        }
      }
    } catch {
      for (const [k, v] of Object.entries(batch)) {
        if (!pendingPushKeys.has(k)) pendingPushKeys.set(k, v);
      }
    }
  };

  const scheduleFlush = () => {
    if (stopped || flushTimer !== null) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      void flushPendingPush();
    }, 60);
  };

  const pullLatestState = async (isInitialHydration = false) => {
    if (stopped) return;
    try {
      const query =
        !isInitialHydration && knownVersion > 0 ? `?sinceVersion=${knownVersion}` : '';
      const res = await fetch(`${stateEndpoint}${query}`);
      if (!res.ok) return;
      const data = (await res.json()) as RemoteStatePayload;
      if (typeof data.version === 'number') {
        knownVersion = Math.max(knownVersion, data.version);
      }
      if (!data.unchanged && data.keys) {
        applyRemoteKeys(data.keys);
      }

      // If server is brand new (version === 0) and this device already has local state, seed it once
      if (isInitialHydration && (data.version ?? 0) === 0) {
        const seedBatch: Record<string, RemoteKeyEntry> = {};
        const now = Date.now();
        for (const key of SYNCED_STORAGE_KEYS) {
          if (data.keys && data.keys[key]) continue;
          const existing = storageGetString(key);
          if (existing !== null && existing !== '[]' && existing !== '{}') {
            seedBatch[key] = { value: existing, updatedAtMs: now };
            localUpdatedAt.set(key, now);
          }
        }
        if (Object.keys(seedBatch).length > 0) {
          for (const [k, v] of Object.entries(seedBatch)) {
            pendingPushKeys.set(k, v);
          }
          scheduleFlush();
        }
      }
    } catch {
      // Offline or server waking up; fallback poll / online listener will retry
    }
  };

  const connectStream = () => {
    if (stopped || typeof EventSource === 'undefined') return;
    try {
      eventSource = new EventSource(streamEndpoint);
      eventSource.addEventListener('ready', (ev) => {
        sseConnected = true;
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as { version?: number };
          if (typeof parsed.version === 'number' && parsed.version > knownVersion) {
            void pullLatestState(false);
          }
        } catch {
          // Ignore malformed ready frame
        }
      });
      eventSource.addEventListener('state_update', (ev) => {
        sseConnected = true;
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as RemoteStatePayload;
          if (typeof parsed.version === 'number') {
            knownVersion = Math.max(knownVersion, parsed.version);
          }
          applyRemoteKeys(parsed.keys);
        } catch {
          // Ignore malformed SSE payload
        }
      });
      eventSource.onerror = () => {
        sseConnected = false;
      };
    } catch {
      sseConnected = false;
    }
  };

  const unsubscribeWrite = registerStorageWriteListener((key, serialized) => {
    if (!SYNCED_STORAGE_KEYS.has(key)) return;
    const now = Date.now();
    localUpdatedAt.set(key, now);
    pendingPushKeys.set(key, { value: serialized, updatedAtMs: now });
    scheduleFlush();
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

  const intervalMs = options.pollIntervalMs ?? 5000;
  pollTimer = setInterval(() => {
    if (pendingPushKeys.size > 0) {
      void flushPendingPush();
    }
    if (!sseConnected) {
      void pullLatestState(false);
    }
  }, intervalMs);

  return () => {
    stopped = true;
    unsubscribeWrite();
    window.removeEventListener('visibilitychange', handleResume);
    window.removeEventListener('online', handleOnline);
    if (flushTimer !== null) clearTimeout(flushTimer);
    if (pollTimer !== null) clearInterval(pollTimer);
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  };
}
