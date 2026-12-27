import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, Lock, Phone, RefreshCw } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { dispatchSystemNotification } from '../../../services/systemNotificationBridge.ts';
import { AZ_PHONE_OPERATORS, type AzOperatorCode } from '../constants/azOperators.ts';
import { formatAz7Digits } from '../utils/authValidation.ts';

interface PhoneAuthFormProps {
  phonePrefix: string;
  requireConsent?: boolean;
  acceptedRules: boolean;
  acceptedSecurity: boolean;
  onError: (msg: string) => void;
  onSubmitPhone: (formattedPhone: string, fullName?: string) => void;
}

function generateSixDigitOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function PhoneAuthForm({
  phonePrefix,
  requireConsent = false,
  acceptedRules,
  acceptedSecurity,
  onError,
  onSubmitPhone,
}: PhoneAuthFormProps) {
  const { t, locale } = useI18n();
  const [phoneOperator, setPhoneOperator] = useState<AzOperatorCode>('050');
  const [phoneInput, setPhoneInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [otpSentCode, setOtpSentCode] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  const pCopy =
    locale === 'en'
      ? {
          phoneErr: 'Please enter a 7-digit mobile number (XXX XX XX).',
          otpErr: 'The 6-digit verification code is incorrect. Please check again.',
          otpTitle: 'WorkLife Verification Code (OTP)',
          otpBody: 'Your sign-in code for',
          azLabel: 'Azerbaijan',
          namePlaceholder: 'Full name (optional)',
          sixDigitTitle: '6-digit verification code',
          codePrefix: 'Code',
          otpPlaceholder: 'Enter 6-digit code',
          changeNumber: 'Change number',
          resendIn: 'Resend',
          verifyBtn: 'Verify & Sign In',
          smsLockedTitle: 'Live SMS Gateway (Azercell / Bakcell / Nar)',
          smsLockedBadge: 'Will be activated in future',
          smsLockedNote: 'Pilot mode shows the verification code on screen without carrier fees.',
        }
      : locale === 'ru'
        ? {
            phoneErr: 'Введите 7-значный номер телефона (XXX XX XX).',
            otpErr: 'Неверный 6-значный код подтверждения. Проверьте ещё раз.',
            otpTitle: 'Код подтверждения WorkLife (OTP)',
            otpBody: 'Ваш код входа для',
            azLabel: 'Азербайджан',
            namePlaceholder: 'Имя и фамилия (необязательно)',
            sixDigitTitle: '6-значный код подтверждения',
            codePrefix: 'Код',
            otpPlaceholder: 'Введите 6-значный код',
            changeNumber: 'Изменить номер',
            resendIn: 'Повторить',
            verifyBtn: 'Подтвердить и войти',
            smsLockedTitle: 'Реальный SMS-шлюз (Azercell / Bakcell / Nar)',
            smsLockedBadge: 'Будет активировано в будущем',
            smsLockedNote: 'В пилотном режиме код отображается на экране без оплаты операторам.',
          }
        : locale === 'tr'
          ? {
              phoneErr: 'Lütfen 7 haneli cep numarasını girin (XXX XX XX).',
              otpErr: '6 haneli doğrulama kodu hatalı. Lütfen tekrar kontrol edin.',
              otpTitle: 'WorkLife Doğrulama Kodu (OTP)',
              otpBody: 'Giriş kodunuz:',
              azLabel: 'Azerbaycan',
              namePlaceholder: 'Ad ve Soyad (isteğe bağlı)',
              sixDigitTitle: '6 haneli doğrulama kodu',
              codePrefix: 'Kod',
              otpPlaceholder: '6 haneli kodu girin',
              changeNumber: 'Numarayı değiştir',
              resendIn: 'Tekrar gönder',
              verifyBtn: 'Doğrula ve Giriş Yap',
              smsLockedTitle: 'Gerçek SMS Ağ Geçidi (Azercell / Bakcell / Nar)',
              smsLockedBadge: 'Gelecekte aktif edilecek',
              smsLockedNote: 'Pilot modda doğrulama kodu operatör ücreti olmadan ekranda gösterilir.',
            }
          : {
              phoneErr: 'Zəhmət olmasa 7 rəqəmli mobil nömrəni daxil edin (XXX XX XX).',
              otpErr: '6 rəqəmli təsdiq kodu yanlışdır. Zəhmət olmasa yenidən yoxlayın.',
              otpTitle: 'WorkLife Təsdiq Kodu (OTP)',
              otpBody: 'üçün giriş kodunuz:',
              azLabel: 'Azərbaycan',
              namePlaceholder: 'Ad və Soyad (opsional)',
              sixDigitTitle: '6 rəqəmli təsdiq kodu',
              codePrefix: 'Kod',
              otpPlaceholder: '6 rəqəmli kodu daxil edin',
              changeNumber: 'Nömrəni dəyiş',
              resendIn: 'Yenidən göndər',
              verifyBtn: 'Təsdiqlə və Daxil ol',
              smsLockedTitle: 'Real SMS Şlüzü (Azercell / Bakcell / Nar)',
              smsLockedBadge: 'Gələcəkdə aktiv ediləcək',
              smsLockedNote: 'Pilot rejimdə təsdiq kodu operator xərci olmadan ekranda göstərilir.',
            };

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setTimeout(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  const sendOtpCode = () => {
    if (requireConsent && (!acceptedRules || !acceptedSecurity)) {
      onError(t('auth.acceptConsentRequired'));
      return;
    }
    const cleanDigits = phoneInput.replace(/\D/g, '');
    if (cleanDigits.length < 7) {
      onError(pCopy.phoneErr);
      return;
    }
    const code = generateSixDigitOtp();
    setOtpSentCode(code);
    setOtpInput('');
    setResendSeconds(30);
    onError('');
    const formattedPhone = `${phonePrefix} ${phoneOperator.slice(1)} ${cleanDigits}`;
    dispatchSystemNotification({
      id: `otp_${Date.now()}`,
      title: pCopy.otpTitle,
      body: `${formattedPhone} ${pCopy.otpBody} ${code}`,
      category: 'notifications',
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!otpSentCode) {
      sendOtpCode();
      return;
    }
    if (otpInput.trim() !== otpSentCode) {
      onError(pCopy.otpErr);
      return;
    }
    const cleanDigits = phoneInput.replace(/\D/g, '');
    const formattedPhone = `${phonePrefix} ${phoneOperator.slice(1)} ${cleanDigits}`;
    onSubmitPhone(formattedPhone, fullNameInput.trim() || undefined);
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="phone-auth-form"
      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
    >
      <div className="space-y-1.5">
        <label
          htmlFor="phone-auth-digits"
          className="text-xs font-semibold text-slate-600 dark:text-slate-300"
        >
          {t('auth.phoneLabel')} ({pCopy.azLabel})
        </label>
        <div className="grid grid-cols-4 gap-1">
          {AZ_PHONE_OPERATORS.map((op) => (
            <button
              key={op.code}
              type="button"
              disabled={Boolean(otpSentCode)}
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
            disabled={Boolean(otpSentCode)}
            value={phoneInput}
            maxLength={9}
            onChange={(e) => setPhoneInput(formatAz7Digits(e.target.value))}
            placeholder="XXX XX XX"
            className="flex-1 min-h-10 px-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500 disabled:opacity-70"
          />
        </div>
        <input
          type="text"
          data-testid="phone-auth-fullname"
          maxLength={60}
          value={fullNameInput}
          onChange={(e) => setFullNameInput(e.target.value)}
          placeholder={pCopy.namePlaceholder}
          className="w-full min-h-9 px-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
        />
      </div>

      {otpSentCode && (
        <div
          data-testid="phone-otp-section"
          className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-teal-800 dark:text-teal-200 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" />
              <span>{pCopy.sixDigitTitle}</span>
            </span>
            <span
              data-testid="phone-otp-code-hint"
              className="font-mono font-extrabold text-teal-700 dark:text-teal-300 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-700"
            >
              {pCopy.codePrefix}: {otpSentCode}
            </span>
          </div>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            data-testid="phone-otp-input"
            value={otpInput}
            onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder={pCopy.otpPlaceholder}
            className="w-full min-h-10 px-3 rounded-xl bg-white dark:bg-[#0F172A] border border-teal-300 dark:border-teal-700 text-xs font-mono tracking-widest text-center outline-none"
          />
          <div className="flex items-center justify-between text-[10.5px]">
            <button
              type="button"
              onClick={() => {
                setOtpSentCode(null);
                setOtpInput('');
              }}
              className="text-slate-500 hover:underline font-semibold cursor-pointer"
            >
              {pCopy.changeNumber}
            </button>
            <button
              type="button"
              disabled={resendSeconds > 0}
              onClick={sendOtpCode}
              className="text-teal-700 dark:text-teal-300 font-bold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{resendSeconds > 0 ? `${pCopy.resendIn} (${resendSeconds}s)` : pCopy.resendIn}</span>
            </button>
          </div>
        </div>
      )}

      <button
        type="submit"
        data-testid="phone-auth-submit-btn"
        className="w-full min-h-10 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        {otpSentCode ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{pCopy.verifyBtn}</span>
          </>
        ) : (
          <>
            <Phone className="w-3.5 h-3.5" />
            <span>{t('auth.phoneContinueBtn')}</span>
          </>
        )}
      </button>

      <div
        data-testid="phone-sms-gateway-locked"
        data-locked="true"
        className="p-2 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-700/60 flex items-start gap-2 text-[10px]"
      >
        <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-0.5 min-w-0">
          <p className="font-extrabold text-amber-900 dark:text-amber-200 leading-tight">
            {pCopy.smsLockedTitle} — {pCopy.smsLockedBadge}
          </p>
          <p className="text-amber-800/80 dark:text-amber-300/85 leading-snug">
            {pCopy.smsLockedNote}
          </p>
        </div>
      </div>
    </form>
  );
}
