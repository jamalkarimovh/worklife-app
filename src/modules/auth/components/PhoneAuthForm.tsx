import { useState, type FormEvent } from 'react';
import { Phone } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { AZ_PHONE_OPERATORS, type AzOperatorCode } from '../constants/azOperators.ts';

interface PhoneAuthFormProps {
  phonePrefix: string;
  acceptedRules: boolean;
  acceptedSecurity: boolean;
  onError: (msg: string) => void;
  onSubmitPhone: (formattedPhone: string) => void;
}

export function PhoneAuthForm({
  phonePrefix,
  acceptedRules,
  acceptedSecurity,
  onError,
  onSubmitPhone,
}: PhoneAuthFormProps) {
  const { t } = useI18n();
  const [phoneOperator, setPhoneOperator] = useState<AzOperatorCode>('050');
  const [phoneInput, setPhoneInput] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!acceptedRules || !acceptedSecurity) {
      onError(t('auth.acceptConsentRequired'));
      return;
    }
    const cleanDigits = phoneInput.replace(/\D/g, '');
    if (cleanDigits.length < 7) {
      onError('Zəhmət olmasa 7 rəqəmli mobil nömrəni daxil edin (məs: 555 12 34).');
      return;
    }
    onSubmitPhone(`${phonePrefix} ${phoneOperator.slice(1)} ${cleanDigits}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
    >
      <div className="space-y-1.5">
        <label
          htmlFor="phone-auth-digits"
          className="text-xs font-semibold text-slate-600 dark:text-slate-300"
        >
          {t('auth.phoneLabel')} (Azərbaycan)
        </label>
        <div className="grid grid-cols-4 gap-1">
          {AZ_PHONE_OPERATORS.map((op) => (
            <button
              key={op.code}
              type="button"
              onClick={() => setPhoneOperator(op.code)}
              className={`min-h-8 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                phoneOperator === op.code
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white dark:bg-[#0F172A] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {op.code}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="min-h-10 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center shrink-0">
            {phonePrefix} {phoneOperator.slice(1)}
          </span>
          <input
            id="phone-auth-digits"
            type="tel"
            inputMode="numeric"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="555 12 34"
            className="flex-1 min-h-10 px-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
          />
        </div>
      </div>

      <button
        type="submit"
        className="w-full min-h-10 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Phone className="w-3.5 h-3.5" />
        <span>{t('auth.phoneContinueBtn')}</span>
      </button>
    </form>
  );
}
