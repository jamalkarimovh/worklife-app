import { describe, expect, it, vi } from 'vitest';
import {
  createLruCache,
  paginateList,
  storageGet,
  storageRemove,
  storageSet,
} from '../../core/storage.ts';

describe('storage, pagination & LRU cache', () => {
  it('reads, writes, and removes JSON safely', () => {
    expect(storageSet('k_test', { a: 1 }).ok).toBe(true);
    expect(storageGet('k_test', { a: 0 })).toEqual({ a: 1 });
    storageRemove('k_test');
    expect(storageGet('k_test', { a: 0 })).toEqual({ a: 0 });
  });

  it('catches QuotaExceededError without throwing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const res = storageSet('k_quota', { big: true });
    expect(res.ok).toBe(false);
    expect(res.quotaExceeded).toBe(true);
  });

  it('paginates lists accurately', () => {
    const items = Array.from({ length: 25 }, (_, i) => i + 1);
    const p1 = paginateList(items, 1, 10);
    expect(p1.items).toHaveLength(10);
    expect(p1.totalPages).toBe(3);
    expect(p1.hasNext).toBe(true);
    expect(p1.hasPrev).toBe(false);

    const p3 = paginateList(items, 3, 10);
    expect(p3.items).toEqual([21, 22, 23, 24, 25]);
    expect(p3.hasNext).toBe(false);
    expect(p3.hasPrev).toBe(true);
  });

  it('evicts least-recently-used entries and expires TTL items', () => {
    vi.useFakeTimers();
    try {
      const cache = createLruCache<string, number>(2, 1000);
      cache.set('a', 1);
      cache.set('b', 2);
      // Touch 'a' so 'b' becomes LRU
      expect(cache.get('a')).toBe(1);
      cache.set('c', 3);
      expect(cache.get('b')).toBeUndefined();
      expect(cache.get('a')).toBe(1);
      expect(cache.get('c')).toBe(3);

      vi.advanceTimersByTime(1100);
      expect(cache.get('a')).toBeUndefined();
      expect(cache.size()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
