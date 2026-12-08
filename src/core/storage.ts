export interface StorageWriteResult {
  ok: boolean;
  quotaExceeded: boolean;
  error?: string;
}

export function storageGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function storageGetString(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

type StorageWriteListener = (key: string, serialized: string) => void;
const storageWriteListeners = new Set<StorageWriteListener>();

export function registerStorageWriteListener(listener: StorageWriteListener): () => void {
  storageWriteListeners.add(listener);
  return () => {
    storageWriteListeners.delete(listener);
  };
}

export function storageSetSilent(key: string, serialized: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, serialized);
  } catch {
    // Ignore storage quota/availability errors during remote hydration
  }
}

export function storageSet<T>(key: string, value: T): StorageWriteResult {
  if (typeof window === 'undefined') {
    return { ok: false, quotaExceeded: false, error: 'SSR_UNAVAILABLE' };
  }
  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    for (const listener of storageWriteListeners) {
      try {
        listener(key, serialized);
      } catch {
        // Never break local writes due to sync listeners
      }
    }
    return { ok: true, quotaExceeded: false };
  } catch (err) {
    const name = err instanceof DOMException ? err.name : '';
    const code = err instanceof DOMException ? err.code : 0;
    const isQuota =
      name === 'QuotaExceededError' ||
      name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      code === 22 ||
      code === 1014;
    return {
      ok: false,
      quotaExceeded: isQuota,
      error: err instanceof Error ? err.message : 'STORAGE_WRITE_FAILED',
    };
  }
}

export function storageRemove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export function paginateList<T>(items: T[], page = 1, pageSize = 20): PaginatedResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.floor(page)));
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    pageSize: safeSize,
    totalItems,
    totalPages,
    hasNext: safePage < totalPages,
    hasPrev: safePage > 1,
  };
}

export interface LruCache<K, V> {
  get: (key: K) => V | undefined;
  set: (key: K, value: V) => void;
  has: (key: K) => boolean;
  delete: (key: K) => void;
  clear: () => void;
  size: () => number;
}

export function createLruCache<K, V>(maxEntries = 100, ttlMs = 10 * 60 * 1000): LruCache<K, V> {
  const map = new Map<K, { value: V; expiresAt: number }>();

  const evictExpired = () => {
    const now = Date.now();
    for (const [k, entry] of map.entries()) {
      if (entry.expiresAt <= now) {
        map.delete(k);
      }
    }
  };

  return {
    get(key: K): V | undefined {
      const entry = map.get(key);
      if (!entry) return undefined;
      if (entry.expiresAt <= Date.now()) {
        map.delete(key);
        return undefined;
      }
      // Refresh recency
      map.delete(key);
      map.set(key, entry);
      return entry.value;
    },
    set(key: K, value: V): void {
      if (map.has(key)) {
        map.delete(key);
      } else if (map.size >= maxEntries) {
        evictExpired();
        while (map.size >= maxEntries) {
          const oldest = map.keys().next();
          if (oldest.done) break;
          map.delete(oldest.value);
        }
      }
      map.set(key, { value, expiresAt: Date.now() + ttlMs });
    },
    has(key: K): boolean {
      return this.get(key) !== undefined;
    },
    delete(key: K): void {
      map.delete(key);
    },
    clear(): void {
      map.clear();
    },
    size(): number {
      evictExpired();
      return map.size;
    },
  };
}
