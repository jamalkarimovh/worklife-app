import { recordAuditEvent } from './auditLedger.ts';
import { storageGet, storageRemove, storageSet } from './storage.ts';

export type OfflineEntityType = 'job' | 'market_order' | 'chat_message' | 'invoice' | 'emas_contract';

export interface OfflineMutation {
  id: string;
  idempotencyKey: string;
  entityType: OfflineEntityType;
  operation: string;
  payload: Record<string, unknown>;
  createdAtIso: string;
  retryCount: number;
  lastError?: string;
}

const OFFLINE_QUEUE_KEY = 'worklife_offline_sync_queue_v3';
const OFFLINE_QUEUE_EVENT = 'worklife:offline-queue-updated';

let nodeQueue: OfflineMutation[] = [];

function notifyQueue(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OFFLINE_QUEUE_EVENT));
  }
}

export function getPendingOfflineMutations(): OfflineMutation[] {
  if (typeof window === 'undefined') return nodeQueue;
  const list = storageGet<OfflineMutation[]>(OFFLINE_QUEUE_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveQueue(list: OfflineMutation[]): void {
  if (typeof window === 'undefined') {
    nodeQueue = list;
  } else {
    storageSet(OFFLINE_QUEUE_KEY, list);
  }
  notifyQueue();
}

/**
 * Enqueues a mutation with idempotencyKey deduplication so flaky networks never create duplicates.
 */
export function enqueueOfflineMutation(params: {
  entityType: OfflineEntityType;
  operation: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
}): OfflineMutation {
  const existing = getPendingOfflineMutations();
  const duplicate = existing.find((item) => item.idempotencyKey === params.idempotencyKey);
  if (duplicate) {
    return duplicate;
  }

  const next: OfflineMutation = {
    id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    idempotencyKey: params.idempotencyKey,
    entityType: params.entityType,
    operation: params.operation,
    payload: params.payload,
    createdAtIso: new Date().toISOString(),
    retryCount: 0,
  };

  saveQueue([...existing, next]);
  return next;
}

export async function flushOfflineMutations(
  executor: (mutation: OfflineMutation) => Promise<boolean>
): Promise<{ flushedCount: number; remainingCount: number; failedCount: number }> {
  const pending = getPendingOfflineMutations();
  if (pending.length === 0) {
    return { flushedCount: 0, remainingCount: 0, failedCount: 0 };
  }

  let flushedCount = 0;
  let failedCount = 0;
  const remaining: OfflineMutation[] = [];

  for (const item of pending) {
    try {
      const ok = await executor(item);
      if (ok) {
        flushedCount += 1;
      } else {
        failedCount += 1;
        remaining.push({
          ...item,
          retryCount: item.retryCount + 1,
          lastError: 'SYNC_REJECTED',
        });
      }
    } catch (err) {
      failedCount += 1;
      remaining.push({
        ...item,
        retryCount: item.retryCount + 1,
        lastError: err instanceof Error ? err.message : 'NETWORK_ERROR',
      });
    }
  }

  saveQueue(remaining);

  if (flushedCount > 0) {
    recordAuditEvent({
      actorUid: 'offline-sync-engine',
      action: 'OFFLINE_SYNC_FLUSHED',
      targetId: `flushed-${flushedCount}`,
      entityType: 'offline_queue',
      severity: 'info',
      source: 'worklife',
      summary: `Offline queue flushed ${flushedCount} operations (${remaining.length} remaining)`,
    });
  }

  return {
    flushedCount,
    remainingCount: remaining.length,
    failedCount,
  };
}

export function subscribeOfflineQueue(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OFFLINE_QUEUE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(OFFLINE_QUEUE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function clearOfflineQueue(): void {
  nodeQueue = [];
  storageRemove(OFFLINE_QUEUE_KEY);
  notifyQueue();
}
