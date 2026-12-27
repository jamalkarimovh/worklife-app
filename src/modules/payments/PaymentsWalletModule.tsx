import { CheckCircle2, Copy, CreditCard, FileText, Lock, Shield } from 'lucide-react';
import { verifyAuditChain } from '../../core/auditLedger.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { readAuditEvents } from '../../core/security.ts';
import { type WalletState } from '../../services/worklifeStore.ts';
import { copyTextToClipboard } from '../../shared/utils/clipboard.ts';

interface PaymentsWalletModuleProps {
  wallet?: WalletState;
  userIdCode?: string;
  userUid?: string;
  userName?: string;
  canViewAudit?: boolean;
  onShowToast: (msg: string) => void;
}

export function PaymentsWalletModule({
  wallet: _wallet,
  userIdCode = '',
  canViewAudit = false,
  onShowToast,
}: PaymentsWalletModuleProps) {
  void _wallet;
  const { t, locale } = useI18n();

  const comingSoonLabel =
    locale === 'en'
      ? 'Available in the future'
      : locale === 'ru'
        ? 'Будет доступно в будущем'
        : locale === 'tr'
          ? 'Gelecekte mümkün olacak'
          : 'Gələcəkdə mümkün olacaq';

  const paymentMethodsLabel =
    locale === 'en'
      ? 'Payment methods'
      : locale === 'ru'
        ? 'Способы оплаты'
        : locale === 'tr'
          ? 'Ödeme yöntemleri'
          : 'Ödəniş üsulları';

  const receiptsLabel =
    locale === 'en'
      ? 'Receipts & Invoices'
      : locale === 'ru'
        ? 'Чеки и накладные'
        : locale === 'tr'
          ? 'Fişler ve Faturalar'
          : 'Çeklər və Qaimələr';

  const isManagementUser = Boolean(canViewAudit);
  const allAudits = isManagementUser ? readAuditEvents() : [];
  const audits = allAudits.slice(0, 5);
  const chainStatus = isManagementUser
    ? verifyAuditChain(allAudits)
    : { valid: true, brokenIndex: -1 };

  const handleCopyIdCode = async () => {
    const ok = await copyTextToClipboard(userIdCode);
    onShowToast(ok ? `ID kod kopyalandı: ${userIdCode}` : 'Kopyalama dəstəklənmir');
  };

  return (
    <div className="p-4 lg:px-6 lg:py-4 space-y-4">
      <div className="space-y-1">
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {t('pay.walletHeading')}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {comingSoonLabel}
        </p>
      </div>

      {/* 8-digit WorkLife ID code */}
      <div className="p-3 rounded-2xl bg-slate-900 dark:bg-[#111A2B] text-white border border-slate-700 dark:border-slate-800/90 flex items-center justify-between gap-2">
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

      {/* Payment methods — locked until launch */}
      <button
        type="button"
        disabled
        aria-disabled="true"
        data-locked="true"
        data-testid="wallet-payment-methods-locked"
        className="w-full p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-amber-300/70 dark:border-amber-700/60 flex items-center justify-between gap-3 opacity-85 cursor-not-allowed text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {paymentMethodsLabel}
            </p>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
              <Lock className="w-3 h-3 shrink-0" />
              <span>{comingSoonLabel}</span>
            </span>
          </div>
        </div>
        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {/* Locked future fintech & fiscal integrations — zero demo balances */}
      <button
        type="button"
        disabled
        aria-disabled="true"
        data-locked="true"
        data-testid="wallet-anipay-escrow-locked"
        className="w-full p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-amber-300/70 dark:border-amber-700/60 flex items-center justify-between gap-3 opacity-85 cursor-not-allowed text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              AniPay / m10 · Komissiya · KOB Abunəlik & Escrow
            </p>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
              <Lock className="w-3 h-3 shrink-0" />
              <span>
                {locale === 'en'
                  ? 'Will be activated in future'
                  : locale === 'ru'
                    ? 'Будет активировано в будущем'
                    : locale === 'tr'
                      ? 'Gelecekte aktif edilecek'
                      : 'Gələcəkdə aktiv ediləcək'}
              </span>
            </span>
          </div>
        </div>
        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      <button
        type="button"
        disabled
        aria-disabled="true"
        data-locked="true"
        data-testid="wallet-eqaime-ekassa-locked"
        className="w-full p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-amber-300/70 dark:border-amber-700/60 flex items-center justify-between gap-3 opacity-85 cursor-not-allowed text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              Elektron Qaimə (e-Qaimə) & e-Kassa Fiskal
            </p>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
              <Lock className="w-3 h-3 shrink-0" />
              <span>
                {locale === 'en'
                  ? 'Will be activated in future'
                  : locale === 'ru'
                    ? 'Будет активировано в будущем'
                    : locale === 'tr'
                      ? 'Gelecekte aktif edilecek'
                      : 'Gələcəkdə aktiv ediləcək'}
              </span>
            </span>
          </div>
        </div>
        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {/* Audit journal is strictly restricted to management (Admin / Super Admin) */}
      {isManagementUser && audits.length > 0 && (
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

      {/* Receipts & Invoices — locked at the very bottom */}
      <button
        type="button"
        disabled
        aria-disabled="true"
        data-locked="true"
        data-testid="wallet-receipts-locked"
        className="w-full p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-amber-300/70 dark:border-amber-700/60 flex items-center justify-between gap-3 opacity-85 cursor-not-allowed text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {receiptsLabel}
            </p>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
              <Lock className="w-3 h-3 shrink-0" />
              <span>{comingSoonLabel}</span>
            </span>
          </div>
        </div>
        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
      </button>
    </div>
  );
}
