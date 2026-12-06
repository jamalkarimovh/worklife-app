import { ShieldCheck } from 'lucide-react';
import { isSafeImageUrl } from '../../core/security.ts';

interface AvatarBadgeProps {
  name: string;
  avatarUrl?: string;
  verified?: boolean;
  sizeClassName?: string;
  toneClassName?: string;
}

export function AvatarBadge({
  name,
  avatarUrl,
  verified = false,
  sizeClassName = 'w-10 h-10 rounded-full',
  toneClassName = 'bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200 border-teal-200 dark:border-teal-700',
}: AvatarBadgeProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase() || 'WL';

  const safeSrc = isSafeImageUrl(avatarUrl) ? avatarUrl : undefined;

  return (
    <div className="relative shrink-0 inline-flex">
      {safeSrc ? (
        <img
          src={safeSrc}
          alt={name}
          className={`${sizeClassName} object-cover border ${toneClassName}`}
        />
      ) : (
        <div
          aria-hidden="true"
          className={`${sizeClassName} border font-extrabold text-xs flex items-center justify-center ${toneClassName}`}
        >
          {initials}
        </div>
      )}
      {verified && (
        <span
          title="Verified"
          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-2xs"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        </span>
      )}
    </div>
  );
}
