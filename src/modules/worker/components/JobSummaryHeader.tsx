import { useState } from 'react';
import { Lock, MapPin, Navigation } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { formatJobPrice, type JobListing } from '../../../services/worklifeStore.ts';
import { JobPhotoLightboxModal } from '../../../shared/components/JobPhotoLightboxModal.tsx';

interface JobSummaryHeaderProps {
  job: JobListing;
  distanceKm: number;
  etaMinutes: number;
  canSeeExactAddress: boolean;
}

export function JobSummaryHeader({
  job,
  distanceKm,
  etaMinutes,
  canSeeExactAddress,
}: JobSummaryHeaderProps) {
  const { t } = useI18n();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const methods =
    job.paymentMethods && job.paymentMethods.length > 0 ? job.paymentMethods : [job.paymentMethod];
  const photos =
    job.photoDataUrls && job.photoDataUrls.length > 0
      ? job.photoDataUrls
      : job.photoDataUrl
        ? [job.photoDataUrl]
        : [];

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
              #{job.jobNumber} · {t(`prof.${job.professionId}`)}
            </span>
            {job.isCrewJob && (job.requiredWorkers ?? 1) > 1 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                👥 Komanda {job.approvedWorkerIds?.length ?? 0}/{job.requiredWorkers}
              </span>
            )}
            {job.urgent && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                {t('map.urgent')}
              </span>
            )}
          </div>
          <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
            {job.title}
          </h3>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono text-sm font-extrabold text-teal-600 dark:text-teal-400">
            {formatJobPrice(job, t('emp.priceNegotiable'))}
          </p>
          <div className="flex items-center justify-end gap-1 flex-wrap mt-0.5">
            {methods.map((pm) => (
              <span
                key={pm}
                className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[9.5px] font-bold text-slate-600 dark:text-slate-300 uppercase"
              >
                {t(`pay.${pm}`)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {photos.length === 1 && (
        <button
          type="button"
          data-testid={`worker-job-photo-btn-${job.id}-0`}
          onClick={() => setLightboxIndex(0)}
          aria-label="Elan şəklini tam ekranda aç"
          className="block w-full rounded-xl overflow-hidden cursor-pointer"
        >
          <img
            src={photos[0]}
            alt={job.title}
            className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
          />
        </button>
      )}
      {photos.length > 1 && (
        <div className="grid grid-cols-2 gap-1.5">
          {photos.map((src, idx) => (
            <button
              key={`${idx}-${src.slice(0, 16)}`}
              type="button"
              data-testid={`worker-job-photo-btn-${job.id}-${idx}`}
              onClick={() => setLightboxIndex(idx)}
              aria-label={`Elan şəkli ${idx + 1} tam ekranda aç`}
              className="block w-full rounded-xl overflow-hidden cursor-pointer"
            >
              <img
                src={src}
                alt={`${job.title} ${idx + 1}`}
                className="w-full h-24 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <JobPhotoLightboxModal
          photos={photos}
          initialIndex={lightboxIndex}
          title={`#${job.jobNumber} · ${job.title}`}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span
            data-testid="worker-job-road-distance"
            className="inline-flex items-center gap-1"
          >
            <Navigation className="w-3.5 h-3.5 text-teal-600" />
            <span>{distanceKm} km (yol)</span>
          </span>
          <span>
            ~{etaMinutes} {t('map.etaMin')}
          </span>
        </div>

        {canSeeExactAddress ? (
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 pt-1">
            <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span>{job.exactAddressNote}</span>
          </p>
        ) : (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{t('map.approxAreaNote')}</span>
          </p>
        )}
      </div>
    </div>
  );
}
