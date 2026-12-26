import { useState } from 'react';
import { Megaphone, Pause, Play, Trash2 } from 'lucide-react';
import { isSafeImageUrl } from '../../../core/security.ts';
import type { MarketPromotion } from '../../../services/worklifeStore.ts';
import { ConfirmActionBox } from '../../../shared/components/ConfirmActionBox.tsx';

interface PromotionsStripProps {
  promos: MarketPromotion[];
  isMarketOwner: boolean;
  onTogglePromo: (promoId: string) => void;
  onDeletePromo: (promoId: string) => void;
}

export function PromotionsStrip({
  promos,
  isMarketOwner,
  onTogglePromo,
  onDeletePromo,
}: PromotionsStripProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const visiblePromos = isMarketOwner ? promos : promos.filter((p) => p.active);

  if (visiblePromos.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
        <Megaphone className="w-3.5 h-3.5" />
        <span>Market Kampaniyaları və Reklamlar</span>
      </p>
      <div className="space-y-2">
        {visiblePromos.map((promo) => (
          <div
            key={promo.id}
            className={`p-3 rounded-2xl border transition-all ${
              promo.active
                ? 'bg-gradient-to-r from-amber-50 to-orange-50/70 dark:from-amber-950/40 dark:to-orange-950/30 border-amber-300 dark:border-amber-800'
                : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-65'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                    {promo.badgeText}
                  </span>
                  <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                    {promo.storeName}
                  </span>
                </div>
                <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {promo.title}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug whitespace-pre-line">
                  {promo.description}
                </p>
              </div>

              {isMarketOwner && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTogglePromo(promo.id)}
                    aria-label={promo.active ? 'Dayandır' : 'Aktivləşdir'}
                    className="min-w-8 min-h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    {promo.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDeleteId((cur) => (cur === promo.id ? null : promo.id))
                    }
                    aria-label="Reklamı sil"
                    className="min-w-8 min-h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {promo.photoDataUrl && isSafeImageUrl(promo.photoDataUrl) && (
              <div className="mt-2 rounded-xl overflow-hidden border border-amber-200 dark:border-amber-800">
                <img
                  src={promo.photoDataUrl}
                  alt={promo.title}
                  className="w-full max-h-48 object-cover"
                />
              </div>
            )}

            {isMarketOwner && confirmDeleteId === promo.id && (
              <div className="mt-2">
                <ConfirmActionBox
                  promptText="Bu reklamı silmək istəyirsiniz?"
                  confirmText="Bəli, sil"
                  cancelText="Xeyr"
                  onConfirm={() => {
                    onDeletePromo(promo.id);
                    setConfirmDeleteId(null);
                  }}
                  onCancel={() => setConfirmDeleteId(null)}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
