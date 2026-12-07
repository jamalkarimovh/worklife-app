import { ShieldCheck } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

interface RulesTermsModalProps {
  acceptedRules: boolean;
  acceptedSecurity: boolean;
  onChangeRules: (val: boolean) => void;
  onChangeSecurity: (val: boolean) => void;
  onClose: () => void;
}

export function RulesTermsModal({
  acceptedRules,
  acceptedSecurity,
  onChangeRules,
  onChangeSecurity,
  onClose,
}: RulesTermsModalProps) {
  const { t } = useI18n();

  return (
    <ModalSheet
      title={t('auth.rulesModalTitle')}
      icon={<ShieldCheck className="w-4 h-4 text-teal-600" />}
      headerClassName="bg-teal-50/60 dark:bg-teal-950/30"
      panelClassName="border-teal-300 dark:border-teal-800"
      closeLabel={t('common.close')}
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
        >
          {t('common.confirm')}
        </button>
      }
    >
      <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            {t('rules.sec1Title')}
          </p>
          <p>{t('rules.sec1Body')}</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            {t('rules.sec2Title')}
          </p>
          <p>{t('rules.sec2Body')}</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            {t('rules.sec3Title')}
          </p>
          <p>{t('rules.sec3Body')}</p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            {t('rules.sec4Title')}
          </p>
          <p>{t('rules.sec4Body')}</p>
        </div>

        <div
          data-testid="terms-ar-law-section"
          className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-1"
        >
          <p className="font-extrabold text-teal-900 dark:text-teal-200">
            {t('rules.sec5Title')}
          </p>
          <p>{t('rules.sec5Body')}</p>
        </div>

        <div
          data-testid="terms-anti-fraud-section"
          className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-1"
        >
          <p className="font-extrabold text-rose-900 dark:text-rose-200">
            {t('rules.sec6Title')}
          </p>
          <p>{t('rules.sec6Body')}</p>
        </div>

        <div className="space-y-2 pt-1">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedRules}
              onChange={(e) => onChangeRules(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
              {t('auth.rulesAcceptLabel')}
            </span>
          </label>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedSecurity}
              onChange={(e) => onChangeSecurity(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
              {t('auth.securityAcceptLabel')}
            </span>
          </label>
        </div>
      </div>
    </ModalSheet>
  );
}
