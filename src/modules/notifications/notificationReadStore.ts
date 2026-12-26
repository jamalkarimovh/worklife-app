import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from '../../services/store/eventBus.ts';

const READ_NOTIFS_BASE_KEY = 'worklife_read_notif_ids_v1';
const DISMISSED_NOTIFS_BASE_KEY = 'worklife_dismissed_notif_ids_v1';
const DISMISSED_PUSH_IDS_KEY = 'worklife_dismissed_push_ids_v1';
const MAX_READ_IDS = 2000;

function getReadKey(accountUid?: string): string {
  return accountUid ? `${READ_NOTIFS_BASE_KEY}_${accountUid}` : READ_NOTIFS_BASE_KEY;
}

function getDismissedKey(accountUid?: string): string {
  return accountUid ? `${DISMISSED_NOTIFS_BASE_KEY}_${accountUid}` : DISMISSED_NOTIFS_BASE_KEY;
}

export function loadReadNotificationIds(accountUid?: string): string[] {
  const list = storageGet<unknown>(getReadKey(accountUid), []);
  return Array.isArray(list) ? (list as string[]) : [];
}

export function markNotificationsRead(ids: string[], accountUid?: string): string[] {
  if (ids.length === 0) return loadReadNotificationIds(accountUid);
  const existing = loadReadNotificationIds(accountUid);
  const merged = Array.from(new Set([...ids, ...existing])).slice(0, MAX_READ_IDS);
  storageSet(getReadKey(accountUid), merged);
  notifyStateChange();
  return merged;
}

export function loadDismissedNotificationIds(accountUid?: string): string[] {
  const scoped = storageGet<unknown>(getDismissedKey(accountUid), []);
  const unscoped = accountUid ? storageGet<unknown>(DISMISSED_NOTIFS_BASE_KEY, []) : [];
  const a = Array.isArray(scoped) ? (scoped as string[]) : [];
  const b = Array.isArray(unscoped) ? (unscoped as string[]) : [];
  return Array.from(new Set([...a, ...b]));
}

export function dismissNotificationIds(ids: string[], accountUid?: string): string[] {
  if (ids.length === 0) return loadDismissedNotificationIds(accountUid);
  const existing = loadDismissedNotificationIds(accountUid);
  const merged = Array.from(new Set([...ids, ...existing])).slice(0, MAX_READ_IDS);
  storageSet(getDismissedKey(accountUid), merged);

  // Mirror dismissed IDs into push-dedup storage so deleted notifications never fire again
  const pushExisting = storageGet<unknown>(DISMISSED_PUSH_IDS_KEY, []);
  const pushScoped = ids.map((id) => (accountUid ? `${accountUid}:${id}` : id));
  const pushMerged = Array.from(
    new Set([
      ...pushScoped,
      ...ids,
      ...(Array.isArray(pushExisting) ? (pushExisting as string[]) : []),
    ])
  ).slice(0, MAX_READ_IDS);
  storageSet(DISMISSED_PUSH_IDS_KEY, pushMerged);

  notifyStateChange();
  return merged;
}

export function clearDismissedNotificationIds(accountUid?: string): void {
  storageSet(getDismissedKey(accountUid), []);
  storageSet(DISMISSED_PUSH_IDS_KEY, []);
  notifyStateChange();
}
