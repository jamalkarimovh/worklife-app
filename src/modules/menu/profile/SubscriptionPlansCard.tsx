import { useState } from 'react';
import { Check, Crown } from 'lucide-react';
import {
  COURIER_SUBSCRIPTION_TIERS,
  MARKET_SUBSCRIPTION_TIERS,
  SUBSCRIPTION_TIERS,
  getActiveCountry,
  type SubscriptionTierId,
} from '../../../core/countryConfig.ts';
import type { PublicUserAccount } from '../../../core/security.ts';
import type { PendingSubscriptionTarget } from './SubscriptionCheckoutModal.tsx';

interface SubscriptionPlansCardProps {
  account: PublicUserAccount;
  onSelectFreeTier: (role: 'worker' | 'market' | 'delivery', tier: SubscriptionTierId) => void;
  onRequestUpgrade: (target: PendingSubscriptionTarget) => void;
}

export function SubscriptionPlansCard({
  account,
  onSelectFreeTier,
  onRequestUpgrade,
}: SubscriptionPlansCardProps) {
  const country = getActiveCountry(account.countryCode || 'AZ');
  const [subPlanTab, setSubPlanTab] = useState<'worker' | 'market' | 'delivery' | 'employer'>(
    'worker'
  );

  const currentWorkerTier = account.subscriptionTier ?? 'standart';
  const currentMarketTier = account.marketSubscriptionTier ?? 'standart';
  const currentCourierTier = account.courierSubscriptionTier ?? 'standart';

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
          <Crown className="w-3.5 h-3.5 text-amber-500" />
          <span>Bölmələr üzrə Abunəlik Planları</span>
        </p>
      </div>

      <div
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        role="tablist"
        aria-label="Subscription roles"
      >
        {[
          { id: 'worker' as const, label: 'Usta' },
          { id: 'market' as const, label: 'Market' },
          { id: 'delivery' as const, label: 'Kuryer' },
          { id: 'employer' as const, label: 'İş verən' },
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            role="tab"
            aria-selected={subPlanTab === tb.id}
            onClick={() => setSubPlanTab(tb.id)}
            className={`min-h-8 rounded-lg text-[10.5px] font-bold cursor-pointer ${
              subPlanTab === tb.id
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {subPlanTab === 'employer' ? (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-1">
          <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
            İş Verən Paketləri
          </p>
          <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
            Tezliklə (Nəzərdə tutulub)
          </p>
          <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
            Hazırda İş verən bölməsindən elan paylaşmaq və usta seçmək pulsuzdur.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {(['standart', 'pro', 'ultra'] as SubscriptionTierId[]).map((tierId) => {
            const cfg =
              subPlanTab === 'worker'
                ? SUBSCRIPTION_TIERS[tierId]
                : subPlanTab === 'market'
                  ? MARKET_SUBSCRIPTION_TIERS[tierId]
                  : COURIER_SUBSCRIPTION_TIERS[tierId];
            const activeTierForTab =
              subPlanTab === 'worker'
                ? currentWorkerTier
                : subPlanTab === 'market'
                  ? currentMarketTier
                  : currentCourierTier;
            const active = activeTierForTab === tierId;

            return (
              <button
                key={`${subPlanTab}-${tierId}`}
                type="button"
                onClick={() => {
                  if (active) return;
                  if (cfg.priceAzn === 0) {
                    onSelectFreeTier(subPlanTab, tierId);
                    return;
                  }
                  onRequestUpgrade({
                    role: subPlanTab,
                    tier: tierId,
                    title: cfg.title,
                    priceAzn: cfg.priceAzn,
                  });
                }}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all space-y-1.5 cursor-pointer ${
                  active
                    ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-500 shadow-2xs'
                    : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-800 hover:border-teal-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                      {cfg.title}
                    </span>
                    {active && (
                      <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[9.5px] font-bold inline-flex items-center gap-0.5">
                        <Check className="w-2.5 h-2.5" />
                        <span>Aktiv</span>
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                    {cfg.priceAzn === 0
                      ? 'Pulsuz'
                      : `${cfg.priceAzn} ${country.currencySymbol} / ay`}
                  </span>
                </div>
                <ul className="space-y-0.5">
                  {cfg.features.map((feat, i) => (
                    <li
                      key={i}
                      className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5"
                    >
                      <span className="w-1 h-1 rounded-full bg-teal-500 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
