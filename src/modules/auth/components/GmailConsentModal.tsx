import { useState } from 'react';
import { Mail } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

interface GmailConsentModalProps {
  acceptedRules: boolean;
  acceptedSecurity: boolean;
  onChangeRules: (val: boolean) => void;
  onChangeSecurity: (val: boolean) => void;
  onOpenRulesModal: () => void;
  onConfirm: (email: string) => void;
  onClose: () => void;
}

export function GmailConsentModal({
  acceptedRules,
  acceptedSecurity,
  onChangeRules,
  onChangeSecurity,
  onOpenRulesModal,
  onConfirm,
  onClose,
}: GmailConsentModalProps) {
  const { t } = useI18n();
  const [gmailAddress, setGmailAddress] = useState('elvin.mammadov@gmail.com');
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = () => {
    const clean = gmailAddress.trim();
    if (!clean.includes('@')) {
      setError('Zəhmət olmasa düzgün Gmail ünvanı daxil edin.');
      return;
    }
    if (!acceptedRules || !acceptedSecurity) {
      setError(t('auth.acceptConsentRequired'));
      return;
    }
    setError(null);
    onConfirm(clean);
  };

  return (
    <ModalSheet
      title={t('auth.continueWithGmail')}
      icon={<Mail className="w-4 h-4 text-rose-500" />}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="space-y-1">
          <label
            htmlFor="gmail-consent-input"
            className="text-[11px] font-bold text-slate-600 dark:text-slate-400"
          >
            Gmail ünvanı
          </label>
          <input
            id="gmail-consent-input"
            type="email"
            value={gmailAddress}
            onChange={(e) => setGmailAddress(e.target.value)}
            placeholder="ad@gmail.com"
            className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
          />
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedRules}
              onChange={(e) => onChangeRules(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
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
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {t('auth.securityAcceptLabel')}
            </span>
          </label>
          <button
            type="button"
            onClick={onOpenRulesModal}
            className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            {t('auth.viewRulesBtn')} →
          </button>
        </div>

        {error && (
          <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
          >
            {t('common.confirm')}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
