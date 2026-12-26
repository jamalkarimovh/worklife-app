import { MessageCircle, PhoneCall, Star, UserPlus } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import { buildLocalAvatarSvgDataUri, buildLocalVehicleSvgDataUri } from '../../../shared/utils/avatarFallback.ts';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';

interface CourierCardProps {
  name: string;
  phone?: string;
  rating?: number;
  vehicleBrand?: string;
  vehicleColor?: string;
  vehiclePlate?: string;
  avatarUrl?: string;
  vehiclePhotoUrl?: string;
  statusBadge?: string;
  subtitle?: string;
  showContactLinks?: boolean;
  onAddPersonalCourier?: () => void;
  isPersonalCourier?: boolean;
}

export function CourierCard({
  name,
  phone,
  rating = 4.9,
  vehicleBrand,
  vehicleColor,
  vehiclePlate,
  avatarUrl,
  vehiclePhotoUrl,
  statusBadge,
  subtitle,
  showContactLinks = true,
  onAddPersonalCourier,
  isPersonalCourier = false,
}: CourierCardProps) {
  const { t } = useI18n();
  const safeAvatar = isSafeImageUrl(avatarUrl) ? avatarUrl : buildLocalAvatarSvgDataUri(name);
  const safeVehicle = isSafeImageUrl(vehiclePhotoUrl)
    ? vehiclePhotoUrl
    : buildLocalVehicleSvgDataUri(vehiclePlate);
  const telHref = buildSafeTelHref(phone);
  const waHref = buildSafeWhatsAppHref(phone);

  return (
    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center -space-x-2 shrink-0">
          <img
            src={safeAvatar}
            alt={name}
            className="w-10 h-10 rounded-full object-cover border-2 border-white dark:border-slate-800 bg-slate-100"
          />
          {vehiclePhotoUrl !== undefined && (
            <img
              src={safeVehicle}
              alt={vehicleBrand ?? 'Kuryer avtomobili'}
              className="w-10 h-10 rounded-lg object-cover border-2 border-white dark:border-slate-800 bg-slate-100"
            />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{name}</p>
            <div className="flex items-center gap-1 shrink-0">
              {statusBadge && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-bold">
                  {statusBadge}
                </span>
              )}
              <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-amber-600 dark:text-amber-400">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {(typeof rating === 'number' && Number.isFinite(rating) ? rating : 0).toFixed(1)}
              </span>
            </div>
          </div>

          <p className="text-[10.5px] text-slate-600 dark:text-slate-300 truncate">
            {vehicleBrand || 'Avtomobil'}
            {vehicleColor ? ` (${vehicleColor})` : ''}
            {vehiclePlate ? ` · ${vehiclePlate}` : ''}
          </p>
          {subtitle && (
            <p className="text-[10px] font-bold text-sky-700 dark:text-sky-300 truncate">
              {subtitle}
            </p>
          )}
          {phone && (
            <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{phone}</p>
          )}
        </div>
      </div>

      {showContactLinks && (telHref || waHref) && (
        <div className="flex items-center gap-1.5">
          {telHref && (
            <a
              href={telHref}
              className="flex-1 min-h-8 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"
            >
              <PhoneCall className="w-3 h-3" />
              <span>Zəng</span>
            </a>
          )}
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="flex-1 min-h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"
            >
              <MessageCircle className="w-3 h-3" />
              <span>WhatsApp</span>
            </a>
          )}
        </div>
      )}
      {onAddPersonalCourier && (
        <button
          type="button"
          data-testid="add-personal-courier-btn"
          disabled={isPersonalCourier}
          onClick={onAddPersonalCourier}
          className={`w-full min-h-8 px-2.5 rounded-lg text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 border ${
            isPersonalCourier
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 cursor-default'
              : 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 cursor-pointer'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>
            {isPersonalCourier
              ? t('mkt.personalCourierAddedBadge')
              : t('mkt.addPersonalCourierBtn')}
          </span>
        </button>
      )}
    </div>
  );
}
