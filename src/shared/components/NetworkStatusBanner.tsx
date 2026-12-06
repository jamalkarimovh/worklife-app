import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  flushOfflineMutations,
  getPendingOfflineMutations,
  subscribeOfflineQueue,
} from '../../core/offlineSync.ts';

export function NetworkStatusBanner() {
  const { t } = useI18n();
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [pendingCount, setPendingCount] = useState<number>(
    () => getPendingOfflineMutations().length
  );
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const unsubQueue = subscribeOfflineQueue(() => {
      setPendingCount(getPendingOfflineMutations().length);
    });
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      unsubQueue();
    };
  }, []);

  if (online && pendingCount === 0) return null;

  const handleSync = async () => {
    setSyncing(true);
    try {
      await flushOfflineMutations(async () => true);
    } finally {
      setPendingCount(getPendingOfflineMutations().length);
      setSyncing(false);
    }
  };

  if (!online) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="px-3 py-1.5 bg-amber-500 text-slate-950 text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0"
      >
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span>
          {t('common.offlineBanner')}
          {pendingCount > 0 ? ` (${pendingCount} ${t('common.pendingSync')})` : ''}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="px-3 py-1.5 bg-teal-600 text-white text-[11px] font-bold flex items-center justify-between gap-2 shrink-0"
    >
      <span>
        {pendingCount} {t('common.pendingSync')}
      </span>
      <button
        type="button"
        disabled={syncing}
        onClick={() => void handleSync()}
        className="px-2.5 py-0.5 rounded-lg bg-slate-950/30 hover:bg-slate-950/50 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
      >
        <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
        <span>{t('common.syncNow')}</span>
      </button>
    </div>
  );
}
