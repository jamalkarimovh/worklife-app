import { useState } from 'react';
import { CreditCard } from 'lucide-react';
import { getActiveCountry, type SubscriptionTierId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { loadWallet, paySubscriptionUpgrade } from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

export interface PendingSubscriptionTarget {
  role: 'worker' | 'market' | 'delivery';
  tier: SubscriptionTierId;
  title: string;
  priceAzn: number;
}

interface SubscriptionCheckoutModalProps {
  pending: PendingSubscriptionTarget;
  userIdCode?: string;
  onPaid: (role: 'worker' | 'market' | 'delivery', tier: SubscriptionTierId) => void;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

export function SubscriptionCheckoutModal({
  pending,
  userIdCode,
  onPaid,
  onShowToast,
  onClose,
}: SubscriptionCheckoutModalProps) {
  const { t } = useI18n();
  const country = getActiveCountry('AZ');
  const [payMethod, setPayMethod] = useState<'wallet' | 'm10' | 'gpay' | 'card'>('wallet');
  const [payError, setPayError] = useState<string | null>(null);
  const currentWallet = loadWallet();

  const handleConfirm = () => {
    setPayError(null);
    const res = paySubscriptionUpgrade({
      tier: pending.tier,
      amount: pending.priceAzn,
      method: payMethod,
      idCode: userIdCode,
    });
    if (!res.ok) {
      setPayError(res.error || 'Ödəniş zamanı xəta baş verdi.');
      return;
    }
    onPaid(pending.role, pending.tier);
    onShowToast(`${pending.title} paketi aktivləşdirildi!`);
    onClose();
  };

  return (
    <ModalSheet
      title="Paket Yüksəltmə Ödənişi"
      icon={<CreditCard className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-400/70"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              {pending.title} Paketi
            </p>
            <p className="text-[11px] text-slate-500">Aylıq abunəlik</p>
          </div>
          <span className="font-mono text-base font-extrabold text-teal-600 dark:text-teal-400">
            {pending.priceAzn} {country.currencySymbol}
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Ödəniş üsulunu seçin:
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: 'wallet' as const, label: 'Hesabdan (ID Kod)' },
              { id: 'm10' as const, label: 'm10 Cüzdan' },
              { id: 'gpay' as const, label: 'Google Pay' },
              { id: 'card' as const, label: 'Bank Kartı' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPayMethod(m.id)}
                className={`min-h-10 px-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  payMethod === m.id
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {payMethod === 'wallet' && (
          <div className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-[11px] space-y-0.5">
            <p className="font-bold text-teal-900 dark:text-teal-200">
              ID Kod: <span className="font-mono">{userIdCode ?? '--------'}</span>
            </p>
            <p className="text-teal-700 dark:text-teal-400">
              Mövcud balans: <span className="font-mono font-bold">{currentWallet.workerNetBalance} {country.currencySymbol}</span>
            </p>
          </div>
        )}

        {payError && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
          >
            {payError}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
          >
            Ödənişi Təsdiqlə
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
