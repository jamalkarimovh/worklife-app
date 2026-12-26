import { useCallback, useState } from 'react';
import { storageGet, storageRemove, storageSet } from './storage.ts';

const DRAFT_PREFIX = 'wl_draft_v4:';

function scopedKey(key: string): string {
  return key.startsWith(DRAFT_PREFIX) ? key : `${DRAFT_PREFIX}${key}`;
}

export function loadPersistedDraft<T>(key: string, fallback: T): T {
  return storageGet<T>(scopedKey(key), fallback);
}

export function savePersistedDraft<T>(key: string, value: T): void {
  storageSet(scopedKey(key), JSON.stringify(value));
}

export function clearPersistedDraft(key: string): void {
  storageRemove(scopedKey(key));
}

/**
 * React state hook backed by safe localStorage persistence so switching tabs,
 * portals, or navigating away never loses in-progress user inputs or selections.
 */
export function usePersistedState<T>(
  key: string,
  initialValue: T
): [T, (next: T | ((prev: T) => T)) => void, () => void] {
  const fullKey = scopedKey(key);
  const [state, setState] = useState<T>(() => storageGet<T>(fullKey, initialValue));

  const setPersisted = useCallback(
    (next: T | ((prev: T) => T)) => {
      setState((prev) => {
        const resolved =
          typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        storageSet(fullKey, JSON.stringify(resolved));
        return resolved;
      });
    },
    [fullKey]
  );

  const resetPersisted = useCallback(() => {
    storageRemove(fullKey);
    setState(initialValue);
  }, [fullKey, initialValue]);

  return [state, setPersisted, resetPersisted];
}
