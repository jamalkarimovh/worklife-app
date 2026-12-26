import type { LanguageCode } from '../../core/countryConfig.ts';
import type { CourierVehicleType } from '../../services/store/types.ts';

export type { CourierVehicleType };

export interface CourierVehicleOption {
  id: CourierVehicleType;
  labels: Record<LanguageCode, string>;
  capacityLabels: Record<LanguageCode, string>;
}

export const COURIER_VEHICLE_OPTIONS: readonly CourierVehicleOption[] = [
  {
    id: 'moto',
    labels: {
      az: 'Motosiklet',
      tr: 'Motosiklet',
      ru: 'Мотоцикл',
      en: 'Moto',
    },
    capacityLabels: {
      az: '≤ 25 kq',
      tr: '≤ 25 kg',
      ru: '≤ 25 кг',
      en: '≤ 25 kg',
    },
  },
  {
    id: 'sedan',
    labels: {
      az: 'Minik',
      tr: 'Binek',
      ru: 'Легковой',
      en: 'Sedan',
    },
    capacityLabels: {
      az: '≤ 150 kq',
      tr: '≤ 150 kg',
      ru: '≤ 150 кг',
      en: '≤ 150 kg',
    },
  },
  {
    id: 'minivan',
    labels: {
      az: 'Minivan',
      tr: 'Minivan',
      ru: 'Минивэн',
      en: 'Minivan',
    },
    capacityLabels: {
      az: '≤ 800 kq',
      tr: '≤ 800 kg',
      ru: '≤ 800 кг',
      en: '≤ 800 kg',
    },
  },
  {
    id: 'pickup',
    labels: {
      az: 'Pikap',
      tr: 'Pikap',
      ru: 'Пикап',
      en: 'Pickup',
    },
    capacityLabels: {
      az: '≤ 1.5 t',
      tr: '≤ 1.5 t',
      ru: '≤ 1.5 т',
      en: '≤ 1.5 t',
    },
  },
  {
    id: 'truck',
    labels: {
      az: 'Yük maşını',
      tr: 'Kamyonet',
      ru: 'Грузовик',
      en: 'Truck',
    },
    capacityLabels: {
      az: '≤ 5 t',
      tr: '≤ 5 t',
      ru: '≤ 5 т',
      en: '≤ 5 t',
    },
  },
] as const;

const VALID_VEHICLE_TYPES = new Set<CourierVehicleType>([
  'moto',
  'sedan',
  'minivan',
  'pickup',
  'truck',
]);

export function normalizeCourierVehicleType(v?: unknown): CourierVehicleType {
  if (typeof v === 'string' && VALID_VEHICLE_TYPES.has(v as CourierVehicleType)) {
    return v as CourierVehicleType;
  }
  return 'sedan';
}

export function getCourierVehicleOption(type?: CourierVehicleType): CourierVehicleOption {
  const normalized = normalizeCourierVehicleType(type);
  return COURIER_VEHICLE_OPTIONS.find((opt) => opt.id === normalized) ?? COURIER_VEHICLE_OPTIONS[1];
}

export function CourierVehicleIcon({
  type,
  className = 'w-5 h-5',
}: {
  type?: CourierVehicleType;
  className?: string;
}) {
  const normalized = normalizeCourierVehicleType(type);
  switch (normalized) {
    case 'moto':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="5.5" cy="17" r="3" />
          <circle cx="18.5" cy="17" r="3" />
          <path d="M8.5 17h4l3.2-6h2.3" />
          <path d="M12.5 17 9.5 11H6.5" />
          <path d="M15.5 11 14 8h2.5" />
          <path d="M18.5 14 16.5 9.5" />
        </svg>
      );
    case 'sedan':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M3 14.5 4.8 9.8A2 2 0 0 1 6.7 8.5h8.6a2 2 0 0 1 1.7.95L19.5 13h1a1.5 1.5 0 0 1 1.5 1.5V16a1 1 0 0 1-1 1h-1.2" />
          <path d="M3 14.5V16a1 1 0 0 0 1 1h1.2" />
          <path d="M9.2 17h5.6" />
          <path d="M4.6 13h14.6" />
          <circle cx="7.2" cy="17" r="2" />
          <circle cx="16.8" cy="17" r="2" />
        </svg>
      );
    case 'minivan':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M3 16V8.5A2 2 0 0 1 5 6.5h9.5l4.2 4.3a2 2 0 0 1 .6 1.4V16a1 1 0 0 1-1 1h-1.1" />
          <path d="M3 16a1 1 0 0 0 1 1h1.2" />
          <path d="M9.2 17h5.8" />
          <path d="M3 12h16" />
          <path d="M12.5 6.5V12" />
          <circle cx="7.2" cy="17" r="2" />
          <circle cx="16.9" cy="17" r="2" />
        </svg>
      );
    case 'pickup':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M2.5 16v-3.5h8.5V8a1.5 1.5 0 0 1 1.5-1.5h3.2a1.5 1.5 0 0 1 1.25.67L19.5 11l1.8.8a1.5 1.5 0 0 1 .7 1.28V16a1 1 0 0 1-1 1h-1.1" />
          <path d="M2.5 16a1 1 0 0 0 1 1h1.3" />
          <path d="M8.8 17h6.4" />
          <path d="M11 11.5h7.8" />
          <circle cx="6.8" cy="17" r="2" />
          <circle cx="17.2" cy="17" r="2" />
        </svg>
      );
    case 'truck':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect x="2" y="6" width="12.5" height="9.5" rx="1.2" />
          <path d="M14.5 9.5H18l3.5 3.6V16a1 1 0 0 1-1 1h-1.2" />
          <path d="M2 15.5V16a1 1 0 0 0 1 1h1.5" />
          <path d="M8.5 17h6.8" />
          <circle cx="6.5" cy="17" r="2" />
          <circle cx="17.3" cy="17" r="2" />
        </svg>
      );
  }
}

export function CourierVehicleBadge({
  type,
  locale = 'az',
  testId,
  compact = false,
}: {
  type?: CourierVehicleType;
  locale?: LanguageCode;
  testId?: string;
  compact?: boolean;
}) {
  const normalized = normalizeCourierVehicleType(type);
  const opt = getCourierVehicleOption(normalized);
  const label = opt.labels[locale] ?? opt.labels.az;
  const capacity = opt.capacityLabels[locale] ?? opt.capacityLabels.az;

  return (
    <span
      data-testid={testId}
      data-vehicle-type={normalized}
      title={`${label} · ${capacity}`}
      className={`inline-flex items-center gap-1 rounded-xl border border-sky-300 dark:border-sky-700 bg-sky-100/90 dark:bg-sky-950/70 text-sky-900 dark:text-sky-200 shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[9.5px] font-extrabold' : 'px-2 py-1 text-[10px] font-extrabold'
      }`}
    >
      <CourierVehicleIcon type={normalized} className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
      <span className="leading-none whitespace-nowrap">
        {compact ? label : `${label} · ${capacity}`}
      </span>
    </span>
  );
}
