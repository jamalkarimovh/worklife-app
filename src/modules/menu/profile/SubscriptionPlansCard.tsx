import { Crown } from 'lucide-react';
import type { SubscriptionTierId } from '../../../core/countryConfig.ts';
import type { PublicUserAccount } from '../../../core/security.ts';
import type { PendingSubscriptionTarget } from './SubscriptionCheckoutModal.tsx';

interface SubscriptionPlansCardProps {
  account: PublicUserAccount;
  onSelectFreeTier: (role: 'worker' | 'market' | 'delivery', tier: SubscriptionTierId) => void;
  onRequestUpgrade: (target: PendingSubscriptionTarget) => void;
}

export function SubscriptionPlansCard(_props: SubscriptionPlansCardProps) {
  return (
    <div
      data-testid="subscriptions-coming-soon-notice"
      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-dashed border-slate-300 dark:border-slate-700 space-y-1.5 text-center"
    >
      <div className="inline-flex items-center justify-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
        <Crown className="w-4 h-4 text-amber-500" />
        <span>Abunəlik və Paket Seçimi</span>
      </div>
      <p className="text-xs font-extrabold text-teal-700 dark:text-teal-300">
        Gələcəkdə aktiv olacaq
      </p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
        Hazırda bütün istifadəçilər paket və radius məhdudiyyəti olmadan olduqları şəhərdəki bütün
        elanları sərbəst görə bilərlər.
      </p>
    </div>
  );
}
