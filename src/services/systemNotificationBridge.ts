import { getCloudApiBaseUrl } from './cloudSync.ts';

declare global {
  interface Window {
    WorkLifeNativeBridge?: {
      showSystemNotification?: (
        id: string,
        title: string,
        body: string,
        category?: string
      ) => void;
      syncNotificationSettings?: (
        enabled: boolean,
        userUid: string,
        portal: string
      ) => void;
      getLastKnownLocation?: () => string | null;
      getDeviceHeading?: () => number;
      getDeviceGmailProfile?: () => string | null;
      requestGmailSignIn?: () => void;
      openDirectCamera?: () => void;
      startQrScan?: () => void;
      requestBiometricSignIn?: () => void;
    };
    __worklifeHandleBack?: () => boolean;
    __worklifeOnNativeHeading?: (headingDeg: number) => void;
    __worklifeOnGmailProfile?: (profileJson: string) => void;
    __worklifeOnGmailCancelled?: () => void;
    __worklifeOnCameraPhoto?: (dataUrl: string) => void;
    __worklifeOnQrScanned?: (qrCode: string) => void;
  }
}

const DISPATCHED_NOTIFS_KEY = 'worklife_dispatched_push_ids_v1';
const SYSTEM_NOTIFS_ENABLED_KEY = 'worklife_system_notifs_enabled_v1';
const GLOBAL_DISMISSED_NOTIFS_KEY = 'worklife_dismissed_notif_ids_v1';
const DISMISSED_PUSH_IDS_KEY = 'worklife_dismissed_push_ids_v1';

export function isSystemNotificationsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SYSTEM_NOTIFS_ENABLED_KEY);
    if (raw === null) return true;
    return raw !== 'false' && raw !== '0';
  } catch {
    return true;
  }
}

export function syncNativeNotificationSettings(userUid = '', portal = 'worker'): void {
  if (
    typeof window !== 'undefined' &&
    typeof window.WorkLifeNativeBridge?.syncNotificationSettings === 'function'
  ) {
    try {
      window.WorkLifeNativeBridge.syncNotificationSettings(
        isSystemNotificationsEnabled(),
        userUid,
        portal
      );
    } catch {
      // ignore bridge errors
    }
  }
}

export function setSystemNotificationsEnabled(enabled: boolean): boolean {
  try {
    localStorage.setItem(SYSTEM_NOTIFS_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage limits
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.WorkLifeNativeBridge?.syncNotificationSettings === 'function'
  ) {
    try {
      window.WorkLifeNativeBridge.syncNotificationSettings(enabled, '', '');
    } catch {
      // ignore bridge errors
    }
  }
  return enabled;
}

function loadGlobalDismissedIds(): Set<string> {
  const result = new Set<string>();
  for (const key of [GLOBAL_DISMISSED_NOTIFS_KEY, DISMISSED_PUSH_IDS_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const x of parsed) {
          if (typeof x === 'string') result.add(x);
        }
      }
    } catch {
      // ignore
    }
  }
  return result;
}

function loadDispatchedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DISPATCHED_NOTIFS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveDispatchedIds(ids: Set<string>): void {
  try {
    const recent = Array.from(ids).slice(-2000);
    localStorage.setItem(DISPATCHED_NOTIFS_KEY, JSON.stringify(recent));
  } catch {
    // ignore storage limits
  }
}

/**
 * Sends a notification or chat message to the Android top status bar / notification drawer
 * (via WorkLifeNativeBridge.showSystemNotification), falls back to Web Notification API,
 * and logs to the backend push dispatcher endpoint when available.
 */
export function dispatchSystemNotification(params: {
  id: string;
  title: string;
  body: string;
  category?: string;
  userUid?: string;
  portal?: string;
}): boolean {
  if (!isSystemNotificationsEnabled()) return false;

  const id = params.id.trim();
  const title = params.title.trim();
  const body = params.body.trim();
  if (!id || !title) return false;

  const dismissed = loadGlobalDismissedIds();
  const rawNotifId = id.includes(':') ? id.slice(id.indexOf(':') + 1) : id;
  if (dismissed.has(id) || dismissed.has(rawNotifId)) return false;

  const sent = loadDispatchedIds();
  if (sent.has(id) || sent.has(rawNotifId)) return false;

  sent.add(id);
  sent.add(rawNotifId);
  saveDispatchedIds(sent);

  let delivered = false;

  if (typeof window !== 'undefined' && typeof window.WorkLifeNativeBridge?.showSystemNotification === 'function') {
    try {
      window.WorkLifeNativeBridge.showSystemNotification(
        id,
        title,
        body,
        params.category || 'worklife_general'
      );
      delivered = true;
    } catch {
      // fallback below
    }
  }

  if (!delivered && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (window.Notification.permission === 'granted') {
        new window.Notification(title, { body, tag: id });
        delivered = true;
      }
    } catch {
      // ignore in headless/jsdom
    }
  }

  // Fire-and-forget backend notification sync (skipped in test/offline mode)
  if (typeof fetch === 'function' && typeof window !== 'undefined' && window.location?.protocol !== 'about:') {
    const baseUrl = getCloudApiBaseUrl();
    if (baseUrl) {
      void fetch(`${baseUrl}/api/v1/notifications/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          title,
          body,
          category: params.category || 'worklife_general',
          userUid: params.userUid || '',
          portal: params.portal || '',
        }),
      }).catch(() => undefined);
    }
  }

  return true;
}

export function resetDispatchedNotificationsForTests(): void {
  try {
    localStorage.removeItem(DISPATCHED_NOTIFS_KEY);
    localStorage.removeItem(SYSTEM_NOTIFS_ENABLED_KEY);
  } catch {
    // ignore
  }
}
