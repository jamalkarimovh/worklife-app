import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  Calculator,
  CheckCircle2,
  Copy,
  CreditCard,
  QrCode,
  Shield,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { AZ_PAYMENT_RAILS } from '../../core/azMarketCatalog.ts';
import { calculateAzPayroll2026 } from '../../core/azTaxEngine.ts';
import { verifyAuditChain } from '../../core/auditLedger.ts';
import { getActiveCountry, type PaymentMethodId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { readAuditEvents } from '../../core/security.ts';
import { paginateList } from '../../core/storage.ts';
import {
  topUpWalletByIdCode,
  withdrawWalletToCard,
  type WalletState,
} from '../../services/worklifeStore.ts';
import { copyTextToClipboard } from '../../shared/utils/clipboard.ts';

interface PaymentsWalletModuleProps {
  wallet: WalletState;
  userIdCode?: string;
  onShowToast: (msg: string) => void;
}

export function PaymentsWalletModule({
  wallet,
  userIdCode = '48291735',
  onShowToast,
}: PaymentsWalletModuleProps) {
  const { t, locale } = useI18n();
  const country = getActiveCountry('AZ');
  const [selectedRail, setSelectedRail] = useState<PaymentMethodId>('m10');
  const [walletActionTab, setWalletActionTab] = useState<'topup' | 'withdraw'>('topup');
  const [customTopUpId, setCustomTopUpId] = useState<string | null>(null);
  const [topUpAmountDraft, setTopUpAmountDraft] = useState('50');
  const [withdrawCardDraft, setWithdrawCardDraft] = useState('');
  const [withdrawAmountDraft, setWithdrawAmountDraft] = useState('20');
  const [txLimit, setTxLimit] = useState(5);
  const [taxSalaryDraft, setTaxSalaryDraft] = useState('1500');

  const topUpIdDraft = customTopUpId ?? userIdCode;

  const allAudits = readAuditEvents();
  const audits = allAudits.slice(0, 5);
  const chainStatus = verifyAuditChain(allAudits);
  const pagedTx = paginateList(wallet.transactions, 1, txLimit);
  const payrollPreview = calculateAzPayroll2026(Number(taxSalaryDraft) || 0, 'non_oil_private');

  const railIconMap: Record<PaymentMethodId, typeof Banknote> = {
    birbank: Building2,
    abb: Building2,
    pashabank: Building2,
    m10: Smartphone,
    million: Wallet,
    anipay: QrCode,
    card: CreditCard,
    gpay: Wallet,
    cash: Banknote,
  };

  const rails = AZ_PAYMENT_RAILS.map((r) => ({
    id: r.id,
    title: t(`pay.${r.id}`),
    subtitle: r.subtitle[locale] ?? r.subtitle.az,
    icon: railIconMap[r.id] ?? Wallet,
    badge: r.badge,
  }));

  const handleCopyIdCode = async () => {
    const ok = await copyTextToClipboard(userIdCode);
    onShowToast(ok ? `ID kod kopyalandı: ${userIdCode}` : 'Kopyalama dəstəklənmir');
  };

  const formatCardInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-1">
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {t('pay.walletHeading')}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          WorkLife Escrow & {country.currency} balans idarəetməsi
        </p>
      </div>

      <div className="p-3 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-700 flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase text-teal-400">{t('profile.idCodeLabel')}</p>
          <p className="font-mono text-base font-extrabold tracking-widest mt-0.5">{userIdCode}</p>
        </div>
        <button
          type="button"
          data-testid="wallet-copy-id-btn"
          onClick={() => void handleCopyIdCode()}
          className="min-h-9 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>{t('profile.copyIdBtn')}</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-1">
          <p className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 line-clamp-1">
            {t('pay.escrowBalance')}
          </p>
          <p className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
            {wallet.escrowLocked} {country.currencySymbol}
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1">
          <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 line-clamp-1">
            {t('pay.workerBalance')}
          </p>
          <p className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
            {wallet.workerNetBalance} {country.currencySymbol}
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1">
          <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300 line-clamp-1">
            {t('pay.marketPayable')}
          </p>
          <p className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
            {wallet.marketPayable} {country.currencySymbol}
          </p>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-3">
        <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label="Wallet actions">
          <button
            type="button"
            role="tab"
            aria-selected={walletActionTab === 'topup'}
            onClick={() => setWalletActionTab('topup')}
            className={`min-h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
              walletActionTab === 'topup'
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>{t('pay.topupTab')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={walletActionTab === 'withdraw'}
            onClick={() => setWalletActionTab('withdraw')}
            className={`min-h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
              walletActionTab === 'withdraw'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{t('pay.withdrawTab')}</span>
          </button>
        </div>

        {walletActionTab === 'topup' ? (
          <div className="space-y-2.5">
            <div className="space-y-1">
              <label
                htmlFor="wallet-topup-id"
                className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
              >
                8 rəqəmli WorkLife ID kod
              </label>
              <input
                id="wallet-topup-id"
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={topUpIdDraft}
                onChange={(e) => setCustomTopUpId(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="48291735"
                className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold outline-none focus:border-teal-500"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="wallet-topup-amount"
                className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
              >
                Məbləğ ({country.currencySymbol})
              </label>
              <div className="flex gap-1.5">
                {[10, 25, 50, 100].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopUpAmountDraft(String(amt))}
                    className={`flex-1 min-h-9 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      topUpAmountDraft === String(amt)
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    +{amt} {country.currencySymbol}
                  </button>
                ))}
              </div>
              <input
                id="wallet-topup-amount"
                type="number"
                min={1}
                value={topUpAmountDraft}
                onChange={(e) => setTopUpAmountDraft(e.target.value)}
                className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-teal-500"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const res = topUpWalletByIdCode({
                  idCode: topUpIdDraft,
                  amount: Number(topUpAmountDraft),
                  method: selectedRail,
                });
                if (!res.ok) {
                  onShowToast(res.error || 'Yükləmə uğursuz oldu');
                  return;
                }
                onShowToast(`ID ${topUpIdDraft} balansına +${topUpAmountDraft} ${country.currencySymbol} yükləndi`);
              }}
              className="w-full min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
            >
              ID Kod ilə Hesaba Pul Yüklə ({selectedRail.toUpperCase()})
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="space-y-1">
              <label
                htmlFor="wallet-withdraw-card"
                className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
              >
                Bank kartı nömrəsi (16 rəqəm)
              </label>
              <input
                id="wallet-withdraw-card"
                type="text"
                inputMode="numeric"
                maxLength={19}
                value={withdrawCardDraft}
                onChange={(e) => setWithdrawCardDraft(formatCardInput(e.target.value))}
                placeholder="4169 7388 •••• ••••"
                className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="wallet-withdraw-amount"
                className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
              >
                Çəkiləcək məbləğ (Mövcud: {wallet.workerNetBalance} {country.currencySymbol})
              </label>
              <input
                id="wallet-withdraw-amount"
                type="number"
                min={1}
                value={withdrawAmountDraft}
                onChange={(e) => setWithdrawAmountDraft(e.target.value)}
                className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const res = withdrawWalletToCard({
                  cardNumber: withdrawCardDraft,
                  amount: Number(withdrawAmountDraft),
                });
                if (!res.ok) {
                  onShowToast(res.error || 'Kart çıxarışı uğursuz oldu');
                  return;
                }
                onShowToast(`${withdrawAmountDraft} ${country.currencySymbol} bank kartına köçürüldü`);
                setWithdrawCardDraft('');
              }}
              className="w-full min-h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Bank Kartına Pul Çək
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {t('emp.paymentLabel')}
        </p>
        {rails.map((r) => {
          const Icon = r.icon;
          const active = selectedRail === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setSelectedRail(r.id);
                onShowToast(`${r.title} aktiv ödəniş üsulu seçildi`);
              }}
              className={`w-full text-left p-3 rounded-2xl border flex items-center gap-3 transition-all cursor-pointer ${
                active
                  ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-500'
                  : 'bg-white dark:bg-[#1E293B] border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{r.title}</span>
                  {r.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 dark:bg-slate-700 text-white text-[9px] font-bold">
                      {r.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{r.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1">
        {t('pay.commissionNote')}
      </p>

      {/* 2026 AZ Payroll & Tax Calculator */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
          <Calculator className="w-4 h-4 text-teal-600" />
          <span>{t('pay.taxCalcTitle')}</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            aria-label="Gross AZN"
            value={taxSalaryDraft}
            onChange={(e) => setTaxSalaryDraft(e.target.value)}
            className="w-28 min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold"
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Gross ₼ → Xalis: <strong className="text-emerald-600">{payrollPreview.netSalary} ₼</strong>
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900">
            Gəlir vergi: {payrollPreview.incomeTax} ₼
          </div>
          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900">
            DSMF işçi: {payrollPreview.dsmfEmployee} ₼
          </div>
          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900">
            İTS + İşsiz: {(payrollPreview.itsEmployee + payrollPreview.unemploymentEmployee).toFixed(2)} ₼
          </div>
        </div>
      </div>

      {pagedTx.items.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Son əməliyyatlar ({wallet.transactions.length})
          </p>
          {pagedTx.items.map((tx) => (
            <div
              key={tx.id}
              className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
            >
              <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                {tx.title}
              </span>
              <span
                className={`font-mono font-bold shrink-0 ${
                  tx.amount >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} {country.currencySymbol}
              </span>
            </div>
          ))}
          {pagedTx.hasNext && (
            <button
              type="button"
              onClick={() => setTxLimit((n) => n + 10)}
              className="w-full min-h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Daha çox əməliyyat göstər
            </button>
          )}
        </div>
      )}

      {audits.length > 0 && (
        <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-teal-600" />
              <span>{t('pay.auditTitle')}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-extrabold ${
                chainStatus.valid ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>{chainStatus.valid ? t('pay.chainVerified') : t('pay.chainBroken')}</span>
            </span>
          </div>
          {audits.map((a) => (
            <p key={a.id} className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
              [{a.action}] {a.summary}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
