import { useEffect, useMemo, useRef, useState } from 'react';
import { Bus, Car, Check, Copy, Navigation, TrainFront } from 'lucide-react';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  buildExternalAppLaunchPayload,
  launchExternalTransportApp,
} from '../../../services/externalAppLauncher.ts';
import {
  estimateRideFare,
  getTransitRoutesForDestination,
} from '../../../services/mobilityService.ts';
import { copyTextToClipboard } from '../../../shared/utils/clipboard.ts';

interface JobMobilityTransitPanelProps {
  workerOrigin: Coordinates;
  jobCoords: Coordinates;
  jobNumber: number;
  jobTitle: string;
  jobAddress?: string;
  distanceKm: number;
}

export function JobMobilityTransitPanel({
  workerOrigin,
  jobCoords,
  jobNumber,
  jobTitle,
  jobAddress,
  distanceKm,
}: JobMobilityTransitPanelProps) {
  const { locale, t } = useI18n();
  const [copiedBolt, setCopiedBolt] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const destinationLabel = jobAddress?.trim() || jobTitle;
  const boltPayload = buildExternalAppLaunchPayload('bolt', workerOrigin, jobCoords, destinationLabel);
  const uberPayload = buildExternalAppLaunchPayload('uber', workerOrigin, jobCoords, destinationLabel);
  const wazePayload = buildExternalAppLaunchPayload('waze', workerOrigin, jobCoords, destinationLabel);
  const transitRoutes = useMemo(
    () =>
      getTransitRoutesForDestination(
        jobNumber,
        distanceKm,
        locale,
        'AZ',
        workerOrigin,
        jobCoords
      ),
    [distanceKm, jobCoords, jobNumber, locale, workerOrigin]
  );

  const handleBoltClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    const coordStr = jobAddress?.trim()
      ? `${jobAddress.trim()} (${jobCoords.lat.toFixed(5)}, ${jobCoords.lng.toFixed(5)})`
      : `${jobCoords.lat.toFixed(5)}, ${jobCoords.lng.toFixed(5)}`;
    const ok = await copyTextToClipboard(coordStr);
    if (ok) {
      setCopiedBolt(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopiedBolt(false), 3000);
    }
    launchExternalTransportApp(e, boltPayload, 'worker');
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        <a
          href={boltPayload.webUrl}
          target="_blank"
          rel="noreferrer"
          data-testid="external-launch-bolt"
          onClick={(e) => void handleBoltClick(e)}
          className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white space-y-0.5 transition-colors cursor-pointer block"
        >
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1">
              <Car className="w-3.5 h-3.5" />
              <span>{t('map.boltBtn')}</span>
            </span>
            <span className="font-mono text-[11px]">~{estimateRideFare(distanceKm, 0.95)} ₼</span>
          </div>
          <p className="text-[10px] text-emerald-100 flex items-center gap-1 truncate">
            {copiedBolt ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
            <span>{copiedBolt ? t('map.copiedToast') : t('map.boltSub')}</span>
          </p>
        </a>

        <a
          href={uberPayload.webUrl}
          target="_blank"
          rel="noreferrer"
          data-testid="external-launch-uber"
          onClick={(e) => launchExternalTransportApp(e, uberPayload, 'worker')}
          className="p-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white space-y-0.5 transition-colors cursor-pointer block"
        >
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1">
              <Car className="w-3.5 h-3.5" />
              <span>{t('map.uberBtn')}</span>
            </span>
            <span className="font-mono text-[11px]">~{estimateRideFare(distanceKm, 1.05)} ₼</span>
          </div>
          <p className="text-[10px] text-slate-300 truncate">{t('map.uberSub')}</p>
        </a>

        <a
          href={wazePayload.webUrl}
          target="_blank"
          rel="noreferrer"
          data-testid="external-launch-waze"
          onClick={(e) => launchExternalTransportApp(e, wazePayload, 'worker')}
          className="p-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white space-y-0.5 transition-colors cursor-pointer block"
        >
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5" />
              <span>{t('deliv.openWaze')}</span>
            </span>
            <span className="font-mono text-[10px]">{distanceKm} km</span>
          </div>
          <p className="text-[10px] text-sky-100 truncate">GPS marşrut</p>
        </a>
      </div>

      <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-900 dark:text-sky-200">
          <Bus className="w-3.5 h-3.5" />
          <span>{t('map.transitTitle')}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {transitRoutes.map((tr) => (
            <span
              key={tr.number}
              className={`px-2 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 border ${
                tr.type === 'metro'
                  ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800'
                  : 'bg-white text-sky-800 border-sky-200 dark:bg-slate-900 dark:text-sky-200 dark:border-sky-800'
              }`}
            >
              {tr.type === 'metro' ? (
                <TrainFront className="w-3 h-3" />
              ) : (
                <Bus className="w-3 h-3" />
              )}
              <span>{tr.number}</span>
            </span>
          ))}
        </div>

        <div className="space-y-1">
          {transitRoutes.map((tr) => (
            <div
              key={`${tr.number}-row`}
              className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300"
            >
              <span className="truncate pr-2">
                <strong className="font-mono">{tr.number}</strong> · {tr.corridor}
              </span>
              <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                {tr.etaMinutes} {t('map.etaMin')} · {tr.walkMinutes} {t('map.walkMin')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
