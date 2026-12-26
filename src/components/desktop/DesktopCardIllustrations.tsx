import type { PortalId } from '../../core/countryConfig.ts';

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

export function MenuBlueprintArt({ kind }: { kind: MenuArtKind }) {
  const cls = 'pointer-events-none select-none w-[116px] h-[96px] opacity-30 dark:opacity-25';
  if (kind === 'published') {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-emerald-400`}>
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="24" y="16" width="58" height="68" rx="6" />
          <path d="M36 32 H68 M36 44 H64 M36 56 H54" />
          <path d="M62 66 L96 52 V82 L62 72 Z" />
          <path d="M96 58 C102 60 102 74 96 76" />
        </g>
      </svg>
    );
  }
  if (kind === 'in_progress') {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-amber-400`}>
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="58" cy="48" r="28" strokeDasharray="5 5" />
          <path d="M36 72 L78 30" />
          <path d="M40 30 L80 70" />
          <circle cx="58" cy="48" r="10" />
        </g>
      </svg>
    );
  }
  if (kind === 'reviews') {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-orange-400`}>
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 24 H96 V68 H56 L36 86 V68 H22 Z" />
          <path d="M36 46 H82" strokeOpacity="0.6" />
          <path d="M36 56 H68" strokeOpacity="0.6" />
          <circle cx="42" cy="36" r="3" />
          <circle cx="56" cy="36" r="3" />
          <circle cx="70" cy="36" r="3" />
          <circle cx="84" cy="36" r="3" />
        </g>
      </svg>
    );
  }
  if (kind === 'history' || kind === 'archive') {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-sky-400`}>
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="22" width="66" height="58" rx="6" />
          <path d="M22 38 H88 M40 16 V28 M70 16 V28" />
          <path d="M36 50 H48 M56 50 H68 M36 64 H48" strokeOpacity="0.7" />
          <circle cx="82" cy="70" r="18" fill="none" />
          <path d="M82 60 V70 L89 74" />
        </g>
      </svg>
    );
  }
  if (kind === 'couriers') {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-sky-400`}>
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="34" width="52" height="34" rx="4" />
          <path d="M68 44 H88 L98 56 V68 H68 Z" />
          <circle cx="36" cy="72" r="8" />
          <circle cx="80" cy="72" r="8" />
        </g>
      </svg>
    );
  }
  if (kind === 'professions') {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-slate-400`}>
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="24" y="38" width="72" height="44" rx="6" />
          <path d="M46 38 V28 H74 V38 M24 54 H96" />
          <path d="M54 54 V64 H66 V54" />
        </g>
      </svg>
    );
  }
  if (kind === 'receipts') {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-slate-400`}>
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 16 H84 V84 L75 78 L66 84 L57 78 L48 84 L39 78 L30 84 Z" />
          <path d="M42 32 H72 M42 44 H72 M42 56 H62 M42 68 H56" />
        </g>
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" className={`${cls} text-indigo-400`}>
      <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 86 H98" />
        <rect x="30" y="24" width="38" height="62" rx="2" />
        <rect x="68" y="42" width="24" height="44" rx="2" />
        <path d="M40 36 H58 M40 48 H58 M40 60 H58 M40 72 H58" strokeOpacity="0.7" />
      </g>
    </svg>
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
