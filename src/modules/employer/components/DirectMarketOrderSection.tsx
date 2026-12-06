import { useEffect, useRef, useState } from 'react';
import { Store } from 'lucide-react';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { ProfessionId } from '../../../services/worklifeStore.ts';
import { PROFESSIONS_LIST } from '../../professions/ProfessionsModule.tsx';
import { DirectMarketOrderModal } from './DirectMarketOrderModal.tsx';

interface DirectMarketOrderSectionProps {
  currentCoords?: Coordinates;
}

export function DirectMarketOrderSection({ currentCoords }: DirectMarketOrderSectionProps) {
  const { t } = useI18n();
  const [directCategory, setDirectCategory] = useState<ProfessionId | null>(null);
  const [directSuccessToast, setDirectSuccessToast] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-extrabold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
          <Store className="w-3.5 h-3.5" />
          <span>Market Kateqoriyaları (Usta çağırmadan sifariş)</span>
        </p>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {PROFESSIONS_LIST.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setDirectCategory(cat.id)}
              className="min-h-10 p-2 rounded-xl bg-white dark:bg-[#1E293B] border border-amber-200/80 dark:border-amber-800/70 hover:border-amber-500 text-left flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="text-[10.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
                {t(cat.titleKey)}
              </span>
            </button>
          );
        })}
      </div>

      {directSuccessToast && (
        <div
          role="status"
          className="p-2 rounded-xl bg-emerald-600 text-white text-[11px] font-bold text-center"
        >
          {directSuccessToast}
        </div>
      )}

      {directCategory && (
        <DirectMarketOrderModal
          category={directCategory}
          currentCoords={currentCoords}
          onClose={() => setDirectCategory(null)}
          onSubmitted={(summary, storeName) => {
            setDirectCategory(null);
            setDirectSuccessToast(`${summary} → ${storeName} marketinə göndərildi!`);
            if (timerRef.current) window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(() => setDirectSuccessToast(null), 3500);
          }}
        />
      )}
    </div>
  );
}
