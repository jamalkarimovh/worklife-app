import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Store,
  Truck,
  User,
  Wrench,
} from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  MARKET_PRODUCT_CATEGORIES,
  WORKER_SKILL_OPTIONS,
} from '../../../core/registrationCatalogs.ts';
import { AZ_PHONE_OPERATORS, type AzOperatorCode } from '../constants/azOperators.ts';
import {
  evaluatePasswordRules,
  formatAz7Digits,
  getPasswordValidationError,
  isValidEmailAddress,
  sanitizeAz7Digits,
} from '../utils/authValidation.ts';

export type CompanySubcategory = 'objects' | 'markets' | 'services';

export interface StandardAuthSubmitPayload {
  identifier: string;
  password: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  whatsappPhone?: string;
  whatsappBusinessPhone?: string;
  birthDate?: string;
  gender?: 'male' | 'female' | 'other';
  smsVerified?: boolean;
  workerExperienceYears?: string;
  workerSkills?: string[];
  marketCategories?: string[];
  portal?: PortalId;
  ownedPortals?: PortalId[];
}

export interface StandardAuthSubmitResult {
  ok: boolean;
  error?: string;
  field?: string;
}

interface StandardAuthFormProps {
  isRegisterMode: boolean;
  desktopWide?: boolean;
  initialPortal?: PortalId;
  phonePrefix: string;
  acceptedRules: boolean;
  acceptedSecurity: boolean;
  onChangeRules: (val: boolean) => void;
  onChangeSecurity: (val: boolean) => void;
  onOpenRulesModal?: () => void;
  onForgotPassword?: () => void;
  onDemoLogin?: () => void | Promise<void>;
  onToggleMode: () => void;
  onSubmit: (payload: StandardAuthSubmitPayload) => Promise<StandardAuthSubmitResult | void>;
}

const PLATFORM_CARDS: Array<{
  id: PortalId;
  title: string;
  sub: string;
  icon: typeof BriefcaseBusiness;
  accent: string;
}> = [
  {
    id: 'employer',
    title: 'İşsahibi',
    sub: 'Avtomatik seçili baza bölməsi',
    icon: BriefcaseBusiness,
    accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50',
  },
  {
    id: 'worker',
    title: 'Usta',
    sub: 'Elanları gör və xidmət göstər',
    icon: Wrench,
    accent: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50',
  },
  {
    id: 'delivery',
    title: 'Kuryer',
    sub: 'Market → Usta çatdırılmaları',
    icon: Truck,
    accent: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
  },
  {
    id: 'market',
    title: 'Marketlər',
    sub: 'Tikinti materialları və sifarişlər',
    icon: Store,
    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
  },
  {
    id: 'company',
    title: 'Şirkətlər / Obyektlər',
    sub: 'Obyektlər, Servislər',
    icon: Building2,
    accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
  },
];

export function StandardAuthForm({
  isRegisterMode,
  desktopWide = false,
  initialPortal = 'employer',
  phonePrefix,
  acceptedRules,
  acceptedSecurity,
  onChangeRules,
  onChangeSecurity,
  onOpenRulesModal,
  onForgotPassword,
  onDemoLogin,
  onToggleMode,
  onSubmit,
}: StandardAuthFormProps) {
  const { t, locale } = useI18n();

  const safeInitialPortal: PortalId = initialPortal === 'company' ? 'employer' : initialPortal;
  const [, setSelectedPortal] = useState<PortalId>(safeInitialPortal);
  const [secondRole, setSecondRole] = useState<'none' | 'worker' | 'delivery' | 'market'>(
    safeInitialPortal === 'worker' ||
      safeInitialPortal === 'delivery' ||
      safeInitialPortal === 'market'
      ? safeInitialPortal
      : 'none'
  );

  const comingSoonLabel =
    locale === 'en'
      ? 'Available in the future'
      : locale === 'ru'
        ? 'Будет доступно в будущем'
        : locale === 'tr'
          ? 'Gelecekte mümkün olacak'
          : 'Gələcəkdə mümkün olacaq';

  const demoLoginLabel =
    locale === 'en'
      ? 'Demo Sign In (Temporary)'
      : locale === 'ru'
        ? 'Демо вход (Временно)'
        : locale === 'tr'
          ? 'Demo Giriş (Geçici)'
          : 'Demo Giriş (Müvəqqəti)';

  // Individual registration fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [regPhoneOperator, setRegPhoneOperator] = useState<AzOperatorCode>('050');
  const [regPhoneDigits, setRegPhoneDigits] = useState('');
  const [whatsappOperator, setWhatsappOperator] = useState<AzOperatorCode>('050');
  const [whatsappDigits, setWhatsappDigits] = useState('');
  const [whatsappBusinessOperator, setWhatsappBusinessOperator] = useState<AzOperatorCode>('050');
  const [whatsappBusinessDigits, setWhatsappBusinessDigits] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [workExperienceYears, setWorkExperienceYears] = useState('');
  const [selectedMarketCategories, setSelectedMarketCategories] = useState<string[]>([]);
  const [selectedWorkerSkills, setSelectedWorkerSkills] = useState<string[]>([]);

  const toggleMarketCategory = (id: string) => {
    setSelectedMarketCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleWorkerSkill = (id: string) => {
    setSelectedWorkerSkills((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Mobile SMS OTP state
  const [sentOtpCode, setSentOtpCode] = useState<string | null>(null);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [smsVerified, setSmsVerified] = useState(false);

  // Login / Credentials fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const pwdRules = evaluatePasswordRules(password);
  const firstErrorKey = Object.keys(fieldErrors)[0] ?? null;

  const renderFieldError = (key: string) => {
    const msg = fieldErrors[key];
    if (!msg) return null;
    return (
      <p
        data-testid={`field-error-${key}`}
        role={firstErrorKey === key ? 'alert' : undefined}
        className="text-[11px] font-semibold text-rose-600 dark:text-rose-400"
      >
        {msg}
      </p>
    );
  };

  const handleSendOtp = () => {
    const cleanDigits = sanitizeAz7Digits(regPhoneDigits);
    if (cleanDigits.length < 7) {
      setFieldErrors((prev) => ({
        ...prev,
        phone: 'Kod göndərmək üçün 7 rəqəmli mobil nömrəni daxil edin (XXX XX XX).',
      }));
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSentOtpCode(code);
    setSmsVerified(false);
  };

  const handleVerifyOtp = () => {
    if (sentOtpCode && enteredOtp.trim() === sentOtpCode) {
      setSmsVerified(true);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanPhone7 = sanitizeAz7Digits(regPhoneDigits);
    const cleanWa7 = sanitizeAz7Digits(whatsappDigits);
    const cleanWaBiz7 = sanitizeAz7Digits(whatsappBusinessDigits);

    const formattedPhone = cleanPhone7
      ? `${phonePrefix} ${regPhoneOperator.slice(1)} ${formatAz7Digits(cleanPhone7)}`
      : '';
    const formattedWa = cleanWa7
      ? `${phonePrefix} ${whatsappOperator.slice(1)} ${formatAz7Digits(cleanWa7)}`
      : '';
    const formattedWaBiz = cleanWaBiz7
      ? `${phonePrefix} ${whatsappBusinessOperator.slice(1)} ${formatAz7Digits(cleanWaBiz7)}`
      : '';

    if (!isRegisterMode) {
      setFieldErrors({});
      await onSubmit({
        identifier,
        password,
      });
      return;
    }

    // Inline field-level validation for registration (no top aggregate banner)
    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) nextErrors.firstName = 'Adınızı daxil edin.';
    if (!lastName.trim()) nextErrors.lastName = 'Soyadınızı daxil edin.';

    if (cleanPhone7.length !== 7) {
      nextErrors.phone = 'Mobil nömrə tam 7 rəqəm olmalıdır (XXX XX XX).';
    }
    if (cleanWa7.length > 0 && cleanWa7.length !== 7) {
      nextErrors.whatsapp = 'WhatsApp nömrəsi tam 7 rəqəm olmalıdır (XXX XX XX).';
    }
    if (cleanWaBiz7.length > 0 && cleanWaBiz7.length !== 7) {
      nextErrors.whatsappBusiness = 'WhatsApp Business nömrəsi tam 7 rəqəm olmalıdır (XXX XX XX).';
    }

    const cleanEmail = identifier.trim();
    if (!cleanEmail) {
      nextErrors.identifier = 'Elektron poçt ünvanını daxil edin.';
    } else if (!isValidEmailAddress(cleanEmail)) {
      nextErrors.identifier = 'Düzgün elektron poçt ünvanı daxil edin (məs: ad@mail.com).';
    }

    const pwdErr = getPasswordValidationError(password);
    if (pwdErr) {
      nextErrors.password = pwdErr;
    }

    if (!acceptedRules || !acceptedSecurity) {
      nextErrors.consent = t('auth.acceptConsentRequired');
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});

    // Individual registration: İşsahibi auto-selected + max 1 second role (Usta, Kuryer, or Market)
    const owned: PortalId[] =
      secondRole !== 'none' ? ['employer', secondRole] : ['employer'];
    const active: PortalId = secondRole !== 'none' ? secondRole : 'employer';

    const submitRes = await onSubmit({
      identifier: cleanEmail,
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      fullName: [firstName.trim(), lastName.trim()].filter(Boolean).join(' '),
      phone: formattedPhone,
      whatsappPhone: formattedWa,
      whatsappBusinessPhone: formattedWaBiz,
      birthDate: birthDate.trim(),
      gender,
      smsVerified,
      workerExperienceYears:
        secondRole === 'worker' || secondRole === 'delivery'
          ? workExperienceYears.trim() || undefined
          : undefined,
      workerSkills:
        secondRole === 'worker' && selectedWorkerSkills.length > 0
          ? selectedWorkerSkills
          : undefined,
      marketCategories:
        secondRole === 'market' && selectedMarketCategories.length > 0
          ? selectedMarketCategories
          : undefined,
      portal: active,
      ownedPortals: owned,
    });
    if (submitRes && !submitRes.ok) {
      const targetField = submitRes.field || 'identifier';
      setFieldErrors({ [targetField]: submitRes.error || t('auth.registerValidationError') });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid={isRegisterMode ? 'register-redesigned-form' : 'login-form'}
      className={desktopWide ? 'space-y-4' : 'space-y-3'}
    >
      {isRegisterMode && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Platforma seçimi
            </span>
            <span className="text-[10.5px] font-bold text-teal-700 dark:text-[#2DD4BF]">
              İşsahibi + maks. 1 əlavə rol
            </span>
          </div>

          <div
            data-testid="register-platform-grid"
            className={
              desktopWide ? 'grid grid-cols-2 md:grid-cols-5 gap-2.5' : 'grid grid-cols-2 gap-1.5'
            }
          >
            {PLATFORM_CARDS.map((card) => {
              const Icon = card.icon;
              const isCompanyLocked = card.id === 'company';
              const isSelected =
                !isCompanyLocked && (card.id === 'employer' || secondRole === card.id);

              return (
                <button
                  key={card.id}
                  type="button"
                  data-testid={`register-category-${card.id}`}
                  data-locked={isCompanyLocked ? 'true' : undefined}
                  disabled={isCompanyLocked}
                  aria-disabled={isCompanyLocked ? 'true' : undefined}
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (isCompanyLocked) return;
                    if (card.id === 'employer') {
                      setSelectedPortal('employer');
                      setSecondRole('none');
                    } else if (
                      card.id === 'worker' ||
                      card.id === 'delivery' ||
                      card.id === 'market'
                    ) {
                      setSelectedPortal(card.id);
                      setSecondRole(card.id);
                    }
                  }}
                  className={`relative p-2.5 rounded-xl border text-left flex items-start gap-2 transition-colors ${
                    isCompanyLocked
                      ? `${desktopWide ? '' : 'col-span-2 '}bg-slate-100 dark:bg-[#101827] border-slate-200 dark:border-slate-800 opacity-75 cursor-not-allowed`
                      : isSelected
                        ? 'bg-white dark:bg-[#142334] border-teal-500 dark:border-[#2DD4BF] ring-1 ring-teal-500/30 cursor-pointer'
                        : 'bg-slate-50 dark:bg-[#141F33] border-slate-200 dark:border-slate-700/80 hover:border-teal-500/50 cursor-pointer'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.accent}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight ${desktopWide ? 'break-words' : 'truncate'}`}>
                      {card.title}
                    </p>
                    <p
                      className={`text-[9.5px] leading-snug mt-0.5 ${
                        isCompanyLocked
                          ? 'text-amber-700 dark:text-amber-300 font-bold'
                          : `text-slate-500 dark:text-slate-400 ${desktopWide ? '' : 'truncate'}`
                      }`}
                    >
                      {isCompanyLocked ? comingSoonLabel : card.sub}
                    </p>
                  </div>
                  {isCompanyLocked ? (
                    <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  ) : isSelected ? (
                    <span className="w-4 h-4 rounded-full bg-teal-600 dark:bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div
            data-testid="individual-role-limit-box"
            className={
              desktopWide
                ? 'px-4 py-3 rounded-xl bg-indigo-50/70 dark:bg-[#16203B]/90 border border-indigo-200 dark:border-indigo-500/30 space-y-2 text-center'
                : 'p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1.5'
            }
          >
            <p className="text-[10.5px] font-extrabold text-indigo-900 dark:text-indigo-200">
              1-ci rol: İşsahibi (Avtomatik seçili) · 2-ci rol seçimi (3-cü seçim yoxdur):
            </p>
            <div className={desktopWide ? 'flex flex-wrap items-center justify-center gap-2' : 'grid grid-cols-2 gap-1.5'}>
              {[
                { id: 'none' as const, label: 'Yalnız İşsahibi' },
                { id: 'worker' as const, label: '+ Usta' },
                { id: 'delivery' as const, label: '+ Kuryer' },
                { id: 'market' as const, label: '+ Market' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`second-role-${opt.id}`}
                  onClick={() => {
                    setSecondRole(opt.id);
                    setSelectedPortal(opt.id === 'none' ? 'employer' : opt.id);
                  }}
                  className={
                    desktopWide
                      ? `min-h-8 px-4 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                          secondRole === opt.id
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-900/40'
                            : 'bg-white dark:bg-[#0D1526] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400/70'
                        }`
                      : `min-h-8 px-2 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                          secondRole === opt.id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {(secondRole === 'worker' || secondRole === 'delivery') && (
            <div
              data-testid="register-work-experience-section"
              className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-1"
            >
              <label
                htmlFor="auth-work-experience"
                className="block text-[10.5px] font-extrabold text-teal-900 dark:text-teal-200"
              >
                {locale === 'en'
                  ? 'Work experience (years)'
                  : locale === 'ru'
                    ? 'Опыт работы (лет)'
                    : locale === 'tr'
                      ? 'İş tecrübesi (yıl)'
                      : 'İş təcrübəsi (neçə il)'}
              </label>
              <input
                id="auth-work-experience"
                data-testid="register-work-experience-input"
                type="text"
                inputMode="numeric"
                maxLength={24}
                value={workExperienceYears}
                onChange={(e) => setWorkExperienceYears(e.target.value)}
                placeholder={
                  locale === 'en'
                    ? 'e.g. 5 years'
                    : locale === 'ru'
                      ? 'Напр: 5 лет'
                      : locale === 'tr'
                        ? 'Örn: 5 yıl'
                        : 'Məs: 5 il'
                }
                className="w-full min-h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-teal-300/70 dark:border-teal-700 text-xs outline-none focus:border-teal-500"
              />
            </div>
          )}

          {secondRole === 'worker' && (
            <div
              data-testid="register-worker-skills-section"
              className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold text-teal-900 dark:text-teal-200">
                  Bacarıqlar / Gördüyünüz işlər (birdən çox seçin)
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-teal-600 text-white text-[9.5px] font-black shrink-0">
                  {selectedWorkerSkills.length} seçilib
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WORKER_SKILL_OPTIONS.map((skill) => {
                  const active = selectedWorkerSkills.includes(skill.id);
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      data-testid={`register-worker-skill-${skill.id}`}
                      aria-pressed={active}
                      onClick={() => toggleWorkerSkill(skill.id)}
                      className={`min-h-8 px-2.5 py-1 rounded-lg border text-[10.5px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-teal-200 dark:border-teal-800 hover:border-teal-400'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {skill.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {secondRole === 'market' && (
            <div
              data-testid="register-market-categories-section"
              className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold text-emerald-900 dark:text-emerald-200">
                  Marketdə satılan mal növləri (birdən çox seçin)
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-black shrink-0">
                  {selectedMarketCategories.length} seçilib
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MARKET_PRODUCT_CATEGORIES.map((cat) => {
                  const active = selectedMarketCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`register-market-cat-${cat.id}`}
                      aria-pressed={active}
                      onClick={() => toggleMarketCategory(cat.id)}
                      className={`min-h-8 px-2.5 py-1 rounded-lg border text-[10.5px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-emerald-200 dark:border-emerald-800 hover:border-emerald-400'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div
        className={
          desktopWide && isRegisterMode
            ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
            : 'space-y-2.5'
        }
      >
        {isRegisterMode && (
          <>
            <div className={desktopWide ? 'contents' : 'grid grid-cols-2 gap-2'}>
              <div className="space-y-1">
                <label htmlFor="auth-firstname" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Ad
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-firstname"
                    type="text"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      clearFieldError('firstName');
                    }}
                    placeholder="Adınız"
                    className={`w-full min-h-10 pl-8 pr-2.5 rounded-xl bg-white dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                      fieldErrors.firstName
                        ? 'border-rose-500 ring-1 ring-rose-500/40'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                </div>
                {renderFieldError('firstName')}
              </div>
              <div className="space-y-1">
                <label htmlFor="auth-lastname" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Soyad
                </label>
                <input
                  id="auth-lastname"
                  type="text"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    clearFieldError('lastName');
                  }}
                  placeholder="Soyadınız"
                  className={`w-full min-h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                    fieldErrors.lastName
                      ? 'border-rose-500 ring-1 ring-rose-500/40'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                />
                {renderFieldError('lastName')}
              </div>
            </div>

            <div className={desktopWide ? 'contents' : 'grid grid-cols-2 gap-2'}>
              <div className="space-y-1">
                <label htmlFor="auth-birthdate" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Doğum tarixi
                </label>
                <input
                  id="auth-birthdate"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full min-h-10 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="auth-gender" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Cinsiyyət
                </label>
                <select
                  id="auth-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                  className="w-full min-h-10 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
                >
                  <option value="male">Kişi</option>
                  <option value="female">Qadın</option>
                  <option value="other">Digər</option>
                </select>
              </div>
            </div>
          </>
        )}

        {isRegisterMode && (
          <>
            <div className={desktopWide ? 'space-y-1 md:order-1' : 'space-y-1'}>
              <label htmlFor="auth-reg-phone" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('auth.phoneLabel')}
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Operator"
                  data-testid="auth-reg-phone-operator"
                  value={regPhoneOperator}
                  onChange={(e) => setRegPhoneOperator(e.target.value as AzOperatorCode)}
                  className="min-h-10 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-teal-500 shrink-0"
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
                    maxLength={9}
                    value={regPhoneDigits}
                    onChange={(e) => {
                      setRegPhoneDigits(formatAz7Digits(e.target.value));
                      clearFieldError('phone');
                    }}
                    placeholder="XXX XX XX"
                    className={`w-full min-h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                      fieldErrors.phone
                        ? 'border-rose-500 ring-1 ring-rose-500/40'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  data-testid="auth-send-otp-btn"
                  onClick={handleSendOtp}
                  className="min-h-10 px-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[10.5px] font-bold shrink-0 cursor-pointer"
                >
                  Kod göndər
                </button>
              </div>
              {renderFieldError('phone')}
              {sentOtpCode && (
                <div
                  data-testid="auth-otp-verify-box"
                  className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-1.5"
                >
                  <p className="text-[10.5px] font-bold text-teal-800 dark:text-teal-200 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>SMS təsdiq kodu ({sentOtpCode}):</span>
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      data-testid="auth-otp-input"
                      value={enteredOtp}
                      onChange={(e) => setEnteredOtp(e.target.value)}
                      placeholder="6 rəqəmli kod"
                      className="flex-1 min-h-8 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                    />
                    <button
                      type="button"
                      data-testid="auth-verify-otp-btn"
                      onClick={handleVerifyOtp}
                      className="min-h-8 px-3 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold cursor-pointer"
                    >
                      {smsVerified ? 'Təsdiqləndi ✓' : 'Təsdiqlə'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className={desktopWide ? 'space-y-1 md:order-3' : 'space-y-1'}>
              <label htmlFor="auth-whatsapp" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                WhatsApp nömrəsi
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="WhatsApp operatoru"
                  data-testid="auth-whatsapp-operator"
                  value={whatsappOperator}
                  onChange={(e) => setWhatsappOperator(e.target.value as AzOperatorCode)}
                  className="min-h-10 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-teal-500 shrink-0"
                >
                  {AZ_PHONE_OPERATORS.map((op) => (
                    <option key={op.code} value={op.code}>
                      {op.code}
                    </option>
                  ))}
                </select>
                <input
                  id="auth-whatsapp"
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  value={whatsappDigits}
                  onChange={(e) => {
                    setWhatsappDigits(formatAz7Digits(e.target.value));
                    clearFieldError('whatsapp');
                  }}
                  placeholder="XXX XX XX"
                  className={`flex-1 min-h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                    fieldErrors.whatsapp
                      ? 'border-rose-500 ring-1 ring-rose-500/40'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                />
              </div>
              {renderFieldError('whatsapp')}
            </div>

            <div className={desktopWide ? 'space-y-1 md:order-4' : 'space-y-1'}>
              <label htmlFor="auth-whatsapp-business" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                WhatsApp Business nömrəsi
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="WhatsApp Business operatoru"
                  data-testid="auth-whatsapp-business-operator"
                  value={whatsappBusinessOperator}
                  onChange={(e) => setWhatsappBusinessOperator(e.target.value as AzOperatorCode)}
                  className="min-h-10 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-teal-500 shrink-0"
                >
                  {AZ_PHONE_OPERATORS.map((op) => (
                    <option key={op.code} value={op.code}>
                      {op.code}
                    </option>
                  ))}
                </select>
                <input
                  id="auth-whatsapp-business"
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  value={whatsappBusinessDigits}
                  onChange={(e) => {
                    setWhatsappBusinessDigits(formatAz7Digits(e.target.value));
                    clearFieldError('whatsappBusiness');
                  }}
                  placeholder="XXX XX XX"
                  className={`flex-1 min-h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                    fieldErrors.whatsappBusiness
                      ? 'border-rose-500 ring-1 ring-rose-500/40'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                />
              </div>
              {renderFieldError('whatsappBusiness')}
            </div>
          </>
        )}

        <div className={desktopWide && isRegisterMode ? 'space-y-1 md:order-2' : 'space-y-1'}>
          <label htmlFor="auth-identifier" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t('auth.loginOrEmail')}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-identifier"
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                clearFieldError('identifier');
              }}
              placeholder={t('auth.loginOrEmailPlaceholder')}
              className={`w-full min-h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                fieldErrors.identifier
                  ? 'border-rose-500 ring-1 ring-rose-500/40'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            />
          </div>
          {renderFieldError('identifier')}
        </div>

        <div className={desktopWide && isRegisterMode ? 'space-y-1 md:order-5 md:col-span-2' : 'space-y-1'}>
          <label htmlFor="auth-password" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t('auth.password')}
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError('password');
              }}
              placeholder={isRegisterMode ? 'Min. 8 simvol (A-z, 0-9, !@#)' : t('auth.passwordPlaceholder')}
              className={`w-full min-h-10 pl-9 pr-11 rounded-xl bg-white dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                fieldErrors.password
                  ? 'border-rose-500 ring-1 ring-rose-500/40'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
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
          {isRegisterMode && (
            <div
              data-testid="register-password-rules"
              className={`grid grid-cols-2 ${desktopWide ? 'md:grid-cols-4' : ''} gap-1 pt-1 text-[10px] font-semibold`}
            >
              {[
                { ok: pwdRules.minLength, label: 'Minimum 8 simvol' },
                { ok: pwdRules.hasUppercase, label: 'Minimum 1 böyük hərf' },
                { ok: pwdRules.hasDigit, label: 'Minimum 1 rəqəm' },
                { ok: pwdRules.hasSymbol, label: 'Minimum 1 simvol' },
              ].map((rule) => (
                <span
                  key={rule.label}
                  className={
                    rule.ok
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {rule.ok ? '✓' : '•'} {rule.label}
                </span>
              ))}
            </div>
          )}
          {renderFieldError('password')}
          {!isRegisterMode && onForgotPassword && (
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="auth-forgot-password-btn"
                onClick={onForgotPassword}
                className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer py-0.5"
              >
                {t('auth.forgotPassword')}
              </button>
            </div>
          )}
        </div>
      </div>

      {isRegisterMode && (
        <div className={desktopWide ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5' : 'space-y-3'}>
        <div
          data-testid="auth-rules-section"
          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-teal-600" />
              <span>{t('auth.rulesSectionTitle')}</span>
            </span>
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
              {acceptedRules && acceptedSecurity
                ? t('auth.rulesAcceptedTag')
                : t('auth.rulesPreviewTag')}
            </span>
          </div>
          <button
            type="button"
            data-testid="auth-open-rules-btn"
            onClick={() => onOpenRulesModal?.()}
            className="w-full min-h-9 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center shadow-none cursor-pointer"
          >
            {t('auth.rulesModalTitle')}
          </button>
          <div
            data-testid="auth-bottom-security-note"
            className="flex items-center justify-center gap-1.5 pt-1 text-[10px] text-slate-500 dark:text-slate-400"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span className="text-center font-semibold">{t('auth.securityNote')}</span>
          </div>
        </div>

        <div
          data-testid="auth-consent-box"
          className={`p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border space-y-1.5 ${
            fieldErrors.consent
              ? 'border-rose-500 ring-1 ring-rose-500/40'
              : 'border-slate-200 dark:border-slate-700'
          }`}
        >
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedRules}
              onChange={(e) => {
                onChangeRules(e.target.checked);
                clearFieldError('consent');
              }}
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
              onChange={(e) => {
                onChangeSecurity(e.target.checked);
                clearFieldError('consent');
              }}
              className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {t('auth.securityAcceptLabel')}
            </span>
          </label>
          {renderFieldError('consent')}
        </div>
        </div>
      )}

      <button
        type="submit"
        data-testid="auth-submit-btn"
        className={
          desktopWide
            ? 'w-full min-h-11 rounded-xl bg-gradient-to-r from-[#0EA5A4] via-[#0D9488] to-[#059669] hover:brightness-105 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-teal-950/30 cursor-pointer transition-all'
            : 'w-full min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-none cursor-pointer'
        }
      >
        <span>{isRegisterMode ? t('auth.createAccountBtn') : t('auth.signInBtn')}</span>
        <ArrowRight className="w-4 h-4" />
      </button>

      {onDemoLogin && (
        <button
          type="button"
          data-testid="auth-demo-login-btn"
          onClick={() => void onDemoLogin()}
          className="w-full min-h-10 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 border border-amber-400/80 dark:border-amber-600/70 text-amber-900 dark:text-amber-200 text-xs font-extrabold flex items-center justify-center gap-2 shadow-none cursor-pointer"
        >
          <User className="w-3.5 h-3.5 shrink-0" />
          <span>{demoLoginLabel}</span>
        </button>
      )}

      <div className="text-center">
        <button
          type="button"
          onClick={onToggleMode}
          className="min-h-9 min-w-9 px-3 rounded-lg text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline shadow-none cursor-pointer inline-flex items-center gap-1"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{isRegisterMode ? t('auth.backToLoginLink') : t('auth.registerLink')}</span>
        </button>
      </div>
    </form>
  );
}
