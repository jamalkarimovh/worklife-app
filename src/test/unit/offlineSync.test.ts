import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearOfflineQueue,
  enqueueOfflineMutation,
  flushOfflineMutations,
  getPendingOfflineMutations,
} from '../../core/offlineSync.ts';

describe('Offline-First Sync Queue', () => {
  beforeEach(() => {
    clearOfflineQueue();
  });

  it('deduplicates by idempotencyKey and retains failed items across retries', async () => {
    const m1 = enqueueOfflineMutation({
      entityType: 'job',
      operation: 'CREATE_JOB',
      payload: { title: 'Test job' },
      idempotencyKey: 'idem-job-101',
    });
    const m1Dup = enqueueOfflineMutation({
      entityType: 'job',
      operation: 'CREATE_JOB',
      payload: { title: 'Test job duplicate' },
      idempotencyKey: 'idem-job-101',
    });
    expect(m1Dup.id).toBe(m1.id);

    enqueueOfflineMutation({
      entityType: 'invoice',
      operation: 'ISSUE_INVOICE',
      payload: { amount: 500 },
      idempotencyKey: 'idem-inv-202',
    });
    expect(getPendingOfflineMutations()).toHaveLength(2);

    const partial = await flushOfflineMutations(async (item) => {
      return item.idempotencyKey === 'idem-job-101';
    });
    expect(partial.flushedCount).toBe(1);
    expect(partial.failedCount).toBe(1);
    expect(partial.remainingCount).toBe(1);

    const remaining = getPendingOfflineMutations();
    expect(remaining[0].idempotencyKey).toBe('idem-inv-202');
    expect(remaining[0].retryCount).toBe(1);

    const done = await flushOfflineMutations(async () => true);
    expect(done.flushedCount).toBe(1);
    expect(done.remainingCount).toBe(0);
  });
});
