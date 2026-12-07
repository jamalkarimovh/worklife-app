interface WorkLifeLogo69Props {
  className?: string;
  dataTestId?: string;
  title?: string;
}

/**
 * Logo #69 — Negativ Məkan WL (Midnight Cobalt edition).
 */
export function WorkLifeLogo69({
  className = 'w-9 h-9',
  dataTestId = 'worklife-logo-69',
  title = 'Worklife Logo',
}: WorkLifeLogo69Props) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      data-testid={dataTestId}
      role="img"
      aria-label={title}
    >
      <rect
        x="6"
        y="6"
        width="88"
        height="88"
        rx="24"
        fill="#1E293B"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="2.5"
      />
      <path
        d="M20 32 L32 68 L44 41 L56 68 L67 32"
        fill="none"
        stroke="#38BDF8"
        strokeWidth="7.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M67 32 V68 H82"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
