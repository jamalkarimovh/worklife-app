import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from '../../services/store/eventBus.ts';

const READ_NOTIFS_BASE_KEY = 'worklife_read_notif_ids_v1';
const MAX_READ_IDS = 300;

function getReadKey(accountUid?: string): string {
  return accountUid ? `${READ_NOTIFS_BASE_KEY}_${accountUid}` : READ_NOTIFS_BASE_KEY;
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
