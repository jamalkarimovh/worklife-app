import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { AZ_PHONE_OPERATORS, type AzOperatorCode } from '../constants/azOperators.ts';

interface StandardAuthFormProps {
  isRegisterMode: boolean;
  phonePrefix: string;
  acceptedRules: boolean;
  acceptedSecurity: boolean;
  onChangeRules: (val: boolean) => void;
  onChangeSecurity: (val: boolean) => void;
  onOpenRulesModal: () => void;
  onToggleMode: () => void;
  onSubmit: (payload: {
    identifier: string;
    password: string;
    fullName?: string;
    phone?: string;
  }) => Promise<void>;
}

export function StandardAuthForm({
  isRegisterMode,
  phonePrefix,
  acceptedRules,
  acceptedSecurity,
  onChangeRules,
  onChangeSecurity,
  onOpenRulesModal,
  onToggleMode,
  onSubmit,
}: StandardAuthFormProps) {
  const { t } = useI18n();
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regPhoneOperator, setRegPhoneOperator] = useState<AzOperatorCode>('050');
  const [regPhoneDigits, setRegPhoneDigits] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const formattedPhone = regPhoneDigits.trim()
      ? `${phonePrefix} ${regPhoneOperator.slice(1)} ${regPhoneDigits.trim()}`
      : '';
    await onSubmit({
      identifier,
      password,
      fullName: isRegisterMode ? fullName : undefined,
      phone: isRegisterMode ? formattedPhone : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {isRegisterMode && (
        <>
          <div className="space-y-1">
            <label
              htmlFor="auth-fullname"
              className="text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {t('auth.fullName')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('auth.fullNamePlaceholder')}
                className="w-full min-h-10 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="auth-reg-phone"
              className="text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {t('auth.phoneLabel')}
            </label>
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Operator"
                value={regPhoneOperator}
                onChange={(e) => setRegPhoneOperator(e.target.value as AzOperatorCode)}
                className="min-h-10 px-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-teal-500 shrink-0"
              >
                {AZ_PHONE_OPERATORS.map((op) => (
                  <option key={op.code} value={op.code}>
                    {op.code}
                  </option>
                ))}
              </select>
              <div className="relative flex-1">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-reg-phone"
                  type="tel"
                  inputMode="numeric"
                  value={regPhoneDigits}
                  onChange={(e) => setRegPhoneDigits(e.target.value)}
                  placeholder="555 12 34"
                  className="w-full min-h-10 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>
        </>
      )}

      <div className="space-y-1">
        <label
          htmlFor="auth-identifier"
          className="text-xs font-semibold text-slate-600 dark:text-slate-300"
        >
          {t('auth.loginOrEmail')}
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-identifier"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={t('auth.loginOrEmailPlaceholder')}
            className="w-full min-h-10 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="auth-password"
          className="text-xs font-semibold text-slate-600 dark:text-slate-300"
        >
          {t('auth.password')}
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('auth.passwordPlaceholder')}
            className="w-full min-h-10 pl-9 pr-11 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="min-w-9 min-h-9 flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {(!acceptedRules || !acceptedSecurity) && (
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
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
      )}

      <button
        type="submit"
        className="w-full min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <span>{isRegisterMode ? t('auth.createAccountBtn') : t('auth.signInBtn')}</span>
        <ArrowRight className="w-4 h-4" />
      </button>

      <div className="text-center">
        <button
          type="button"
          onClick={onToggleMode}
          className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          {isRegisterMode ? t('auth.backToLoginLink') : t('auth.registerLink')}
        </button>
      </div>
    </form>
  );
}
