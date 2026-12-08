import fs from 'node:fs';
import path from 'node:path';
import { Router, type Request, type Response } from 'express';

export interface SyncedKeyEntry {
  value: string;
  updatedAtMs: number;
}

export interface SyncStateRouterOptions {
  persistFilePath?: string | null;
}

export const ALLOWED_SYNC_KEYS = new Set<string>([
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

  let version = 0;
  let updatedAtIso = new Date().toISOString();
  const keys: Record<string, SyncedKeyEntry> = {};
  const sseClients = new Set<Response>();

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
    const data = JSON.stringify({ version, updatedAtIso, keys: changedKeys });
    const frame = `event: state_update\ndata: ${data}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(frame);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  router.get('/', (req: Request, res: Response) => {
    const sinceRaw = req.query.sinceVersion;
    const sinceVersion = typeof sinceRaw === 'string' ? Number(sinceRaw) : NaN;
    if (Number.isFinite(sinceVersion) && sinceVersion >= version) {
      res.json({
        apiVersion: 'v1',
        version,
        updatedAtIso,
        unchanged: true,
        keys: {},
      });
      return;
    }

    res.json({
      apiVersion: 'v1',
      version,
      updatedAtIso,
      unchanged: false,
      keys,
    });
  });

  router.post('/', (req: Request, res: Response) => {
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
      if (!existing || incomingTs >= existing.updatedAtMs) {
        const nextEntry: SyncedKeyEntry = {
          value: entryObj.value,
          updatedAtMs: incomingTs,
        };
        keys[key] = nextEntry;
        acceptedKeys[key] = nextEntry;
      }
    }

    if (Object.keys(acceptedKeys).length > 0) {
      version += 1;
      updatedAtIso = new Date().toISOString();
      persistSnapshot();
      broadcastUpdate(acceptedKeys);
    }

    res.json({
      apiVersion: 'v1',
      version,
      updatedAtIso,
      acceptedCount: Object.keys(acceptedKeys).length,
    });
  });

  router.get('/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`event: ready\ndata: ${JSON.stringify({ version, updatedAtIso })}\n\n`);

    const keepAliveTimer = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAliveTimer);
        sseClients.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAliveTimer);
      sseClients.delete(res);
    });
  });

  return router;
}
