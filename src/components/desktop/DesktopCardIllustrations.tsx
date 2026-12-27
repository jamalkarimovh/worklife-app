import type { PortalId } from '../../core/countryConfig.ts';
import menuHistoryBg from '../../assets/desktop/menu-history.jpg';
import menuInProgressBg from '../../assets/desktop/menu-in-progress.jpg';
import menuProfessionsBg from '../../assets/desktop/menu-professions.jpg';
import menuPublishedBg from '../../assets/desktop/menu-published.jpg';
import menuReceiptsBg from '../../assets/desktop/menu-receipts.jpg';
import menuReviewsBg from '../../assets/desktop/menu-reviews.jpg';
import portalCompanyBg from '../../assets/desktop/portal-company.jpg';
import portalDeliveryBg from '../../assets/desktop/portal-delivery.jpg';

export type MenuArtKind =
  | 'published'
  | 'in_progress'
  | 'reviews'
  | 'history'
  | 'company'
  | 'professions'
  | 'receipts'
  | 'couriers'
  | 'archive';

export type AccountArtKind = 'completed' | 'package' | 'status' | 'contact' | 'personal';

export function PortalBlueprintArt({ portal }: { portal: PortalId }) {
  if (portal === 'employer') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 190 120"
        fill="none"
        className="pointer-events-none select-none w-[170px] h-[112px] text-indigo-400/35 dark:text-indigo-300/25"
      >
        <g stroke="currentColor" strokeWidth="1.2">
          <path d="M24 98 L168 98" strokeDasharray="3 3" />
          <path d="M40 82 L106 60 L158 76 L92 98 Z" />
          <path d="M40 82 L40 94 L92 110 L92 98" />
          <path d="M158 76 L158 88 L92 110" />
          <rect x="78" y="34" width="46" height="30" rx="2" transform="skewY(-16) translate(0 28)" />
          <path d="M84 48 L114 39 M84 55 L108 48" strokeOpacity="0.6" />
          <circle cx="142" cy="40" r="14" strokeDasharray="2 3" />
          <path d="M142 32 V48 M134 40 H150" strokeOpacity="0.7" />
          <rect x="20" y="24" width="38" height="28" rx="3" strokeOpacity="0.55" />
          <path d="M26 33 H50 M26 39 H44 M26 45 H38" strokeOpacity="0.5" />
        </g>
      </svg>
    );
  }

  if (portal === 'worker') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 190 120"
        fill="none"
        className="pointer-events-none select-none w-[170px] h-[112px] text-teal-500/35 dark:text-teal-300/25"
      >
        <g stroke="currentColor" strokeWidth="1.2">
          <path d="M16 100 H176 M36 22 V104 M156 22 V104" strokeDasharray="3 3" strokeOpacity="0.45" />
          <rect x="44" y="54" width="102" height="34" rx="2" />
          <path d="M44 64 H146 M62 64 V88 M128 64 V88" strokeOpacity="0.65" />
          <path d="M58 46 L94 24 L106 36 L70 58 Z" />
          <circle cx="126" cy="36" r="11" />
          <path d="M118 44 L138 24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M78 76 H112" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.6" />
          <rect x="136" y="72" width="22" height="26" rx="2" strokeOpacity="0.6" />
        </g>
      </svg>
    );
  }

  if (portal === 'market') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 190 120"
        fill="none"
        className="pointer-events-none select-none w-[170px] h-[112px] text-amber-500/35 dark:text-amber-300/25"
      >
        <g stroke="currentColor" strokeWidth="1.2">
          <path d="M22 104 L172 104" />
          <path d="M28 18 V104 M84 26 V104 M134 34 V104 M168 40 V104" />
          <path d="M28 32 L168 50 M28 56 L168 68 M28 80 L168 86" />
          <rect x="36" y="20" width="20" height="14" rx="1" />
          <rect x="60" y="24" width="18" height="13" rx="1" />
          <rect x="36" y="42" width="24" height="16" rx="1" />
          <rect x="92" y="44" width="22" height="16" rx="1" />
          <rect x="36" y="66" width="28" height="16" rx="1" />
          <rect x="92" y="68" width="26" height="14" rx="1" />
          <rect x="140" y="54" width="18" height="14" rx="1" />
          <rect x="140" y="74" width="20" height="12" rx="1" />
        </g>
      </svg>
    );
  }

  if (portal === 'delivery') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 190 120"
        fill="none"
        className="pointer-events-none select-none w-[170px] h-[112px] text-sky-500/35 dark:text-sky-300/30"
      >
        <g stroke="currentColor" strokeWidth="1.25">
          <path
            d="M18 96 C54 78, 86 102, 118 76 C136 62, 146 48, 152 38"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <path d="M152 14 C143 14 136 21 136 30 C136 42 152 56 152 56 C152 56 168 42 168 30 C168 21 161 14 152 14 Z" />
          <circle cx="152" cy="30" r="5" />
          <g transform="translate(56 54)">
            <path d="M6 26 L36 14 L74 26 L44 38 Z" />
            <path d="M6 26 V44 L44 56 V38" />
            <path d="M74 26 V44 L44 56" />
            <path d="M44 38 L74 26 L86 34 L86 48 L56 60" strokeOpacity="0.85" />
            <circle cx="24" cy="52" r="5" />
            <circle cx="64" cy="56" r="5" />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 190 120"
      fill="none"
      className="pointer-events-none select-none w-[170px] h-[112px] text-slate-500/35 dark:text-slate-400/25"
    >
      <g stroke="currentColor" strokeWidth="1.2">
        <path d="M18 104 H176" />
        <path d="M44 104 V38 L94 20 V104" />
        <path d="M94 20 L146 38 V104" />
        <path d="M56 46 H82 M56 58 H82 M56 70 H82 M56 82 H82" strokeOpacity="0.65" />
        <path d="M106 46 H134 M106 58 H134 M106 70 H134 M106 82 H134" strokeOpacity="0.65" />
        <path d="M68 30 V104 M120 30 V104" strokeOpacity="0.4" />
        <rect x="82" y="84" width="24" height="20" rx="1" />
      </g>
    </svg>
  );
}

const MENU_CARD_MEDIA: Record<
  MenuArtKind,
  { src: string; tint: string; objectPos?: string; filterClass?: string; opacityClass?: string }
> = {
  published: {
    src: menuPublishedBg,
    tint: 'dark:from-emerald-950/60 dark:via-emerald-900/30 dark:to-transparent',
    objectPos: 'object-[22%_50%]',
    filterClass: 'dark:invert dark:hue-rotate-180 dark:brightness-75 dark:contrast-110',
    opacityClass: 'opacity-28 dark:opacity-45',
  },
  in_progress: {
    src: menuInProgressBg,
    tint: 'dark:from-amber-950/45 dark:via-amber-900/20 dark:to-transparent',
    objectPos: 'object-center',
    filterClass: 'dark:brightness-75 dark:contrast-110',
    opacityClass: 'opacity-26 dark:opacity-50',
  },
  reviews: {
    src: menuReviewsBg,
    tint: 'dark:from-orange-950/65 dark:via-amber-900/35 dark:to-transparent',
    objectPos: 'object-center',
    filterClass: 'saturate-75 dark:brightness-70 dark:contrast-125 dark:saturate-50',
    opacityClass: 'opacity-26 dark:opacity-42',
  },
  history: {
    src: menuHistoryBg,
    tint: 'dark:from-sky-950/50 dark:via-sky-900/20 dark:to-transparent',
    objectPos: 'object-center',
    filterClass: 'dark:brightness-95 dark:contrast-110',
    opacityClass: 'opacity-28 dark:opacity-60',
  },
  archive: {
    src: menuHistoryBg,
    tint: 'dark:from-sky-950/50 dark:via-sky-900/20 dark:to-transparent',
    objectPos: 'object-center',
    filterClass: 'dark:brightness-95 dark:contrast-110',
    opacityClass: 'opacity-28 dark:opacity-60',
  },
  couriers: {
    src: portalDeliveryBg,
    tint: 'dark:from-cyan-950/35 dark:via-cyan-700/20 dark:to-transparent',
    objectPos: 'object-right',
    opacityClass: 'opacity-24 dark:opacity-48',
  },
  professions: {
    src: menuProfessionsBg,
    tint: 'dark:from-slate-950/55 dark:via-slate-800/30 dark:to-transparent',
    objectPos: 'object-[55%_55%]',
    filterClass: 'dark:brightness-70 dark:contrast-110 dark:saturate-75',
    opacityClass: 'opacity-24 dark:opacity-42',
  },
  receipts: {
    src: menuReceiptsBg,
    tint: 'dark:from-slate-950/65 dark:via-slate-800/35 dark:to-transparent',
    objectPos: 'object-[55%_45%]',
    filterClass: 'grayscale-[35%] dark:brightness-65 dark:contrast-115',
    opacityClass: 'opacity-22 dark:opacity-38',
  },
  company: {
    src: portalCompanyBg,
    tint: 'dark:from-indigo-950/45 dark:via-indigo-700/20 dark:to-transparent',
    objectPos: 'object-right',
    opacityClass: 'opacity-22 dark:opacity-36',
  },
};

export function MenuBlueprintArt({ kind }: { kind: MenuArtKind }) {
  const media = MENU_CARD_MEDIA[kind] ?? MENU_CARD_MEDIA.company;
  return (
    <div
      data-testid={`menu-art-${kind}`}
      aria-hidden="true"
      className="pointer-events-none select-none relative w-full h-full overflow-hidden"
    >
      <img
        src={media.src}
        alt=""
        className={`w-full h-full object-cover ${media.objectPos ?? 'object-right'} ${media.filterClass ?? ''} transition-transform duration-500 ${media.opacityClass ?? 'opacity-24 dark:opacity-48'}`}
        style={{
          maskImage:
            'linear-gradient(to left, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.42) 52%, rgba(0,0,0,0) 96%)',
          WebkitMaskImage:
            'linear-gradient(to left, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.42) 52%, rgba(0,0,0,0) 96%)',
        }}
      />
      <div
        className={`hidden dark:block absolute inset-0 bg-gradient-to-l ${media.tint}`}
      />
    </div>
  );
}

export function AccountWatermarkArt({ kind }: { kind: AccountArtKind }) {
  if (kind === 'completed') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 72 72"
        fill="none"
        className="pointer-events-none select-none w-14 h-14 text-slate-400/20"
      >
        <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="12" y="22" width="48" height="36" rx="6" />
          <path d="M26 22 V15 H46 V22" />
          <path d="M27 40 L34 47 L46 33" />
        </g>
      </svg>
    );
  }
  if (kind === 'package') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 72 72"
        fill="none"
        className="pointer-events-none select-none w-14 h-14 text-amber-400/20"
      >
        <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="28" width="44" height="30" rx="4" />
          <path d="M12 22 H60 V28 H12 Z M36 22 V58" />
          <path d="M36 22 C30 12 20 12 22 22 M36 22 C42 12 52 12 50 22" />
        </g>
      </svg>
    );
  }
  if (kind === 'status') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 72 72"
        fill="none"
        className="pointer-events-none select-none w-14 h-14 text-emerald-400/25"
      >
        <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M36 10 L58 19 V35 C58 49 48 58 36 62 C24 58 14 49 14 35 V19 Z" />
          <path d="M27 36 L34 43 L47 29" />
        </g>
      </svg>
    );
  }
  if (kind === 'contact') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 100"
        fill="none"
        className="pointer-events-none select-none w-24 h-24 text-teal-400/15"
      >
        <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 24 C28 18 36 16 40 22 L48 34 C50 38 48 42 44 44 C48 54 58 64 68 68 C70 64 74 62 78 64 L90 72 C96 76 94 84 88 86 C60 88 26 54 28 24 Z" />
          <path d="M64 24 C78 24 88 34 88 48 M64 36 C71 36 76 41 76 48" strokeOpacity="0.6" />
        </g>
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 100"
      fill="none"
      className="pointer-events-none select-none w-24 h-24 text-slate-400/15"
    >
      <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="20" y="18" width="80" height="62" rx="8" />
        <circle cx="44" cy="44" r="10" />
        <path d="M30 66 C34 58 54 58 58 66" />
        <path d="M66 38 H88 M66 50 H88 M66 62 H80" />
      </g>
    </svg>
  );
}
