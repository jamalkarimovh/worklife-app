import { useEffect, useRef, useState } from 'react';
import { Fingerprint, Globe, KeyRound, Lock, Moon, Phone, ShieldCheck, Sun } from 'lucide-react';
import { WorkLifeLogo69 } from '../../components/ui/WorkLifeLogo69.tsx';
import { getActiveCountry, type LanguageCode, type PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { storageGet } from '../../core/storage.ts';
import { useTheme } from '../../core/theme.tsx';
import { ModalSheet } from '../../shared/components/ModalSheet.tsx';
import { DEMO_UNLOCKED_PORTALS, DEMO_USER_EMAIL, useAuth } from './AuthContext.tsx';
import { AZ_PHONE_OPERATORS, type AzOperatorCode } from './constants/azOperators.ts';
import { PhoneAuthForm } from './components/PhoneAuthForm.tsx';
import { RulesTermsModal } from './components/RulesTermsModal.tsx';
import { StandardAuthForm, type StandardAuthSubmitPayload } from './components/StandardAuthForm.tsx';
import {
  evaluatePasswordRules,
  formatAz7Digits,
  getPasswordValidationError,
  isValidEmailAddress,
  sanitizeAz7Digits,
} from './utils/authValidation.ts';

interface AuthScreenProps {
  initialRegisterMode?: boolean;
  onExitPreview?: () => void;
  desktopWide?: boolean;
  onModeChange?: (isRegister: boolean) => void;
}

export function AuthScreen({
  initialRegisterMode = false,
  onExitPreview,
  desktopWide = false,
  onModeChange,
}: AuthScreenProps = {}) {
  const { signInWithCredentials, resetPasswordWithPhone } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const country = getActiveCountry('AZ');

  const [isRegisterMode, setIsRegisterMode] = useState(initialRegisterMode);
  useEffect(() => {
    onModeChange?.(isRegisterMode);
  }, [isRegisterMode, onModeChange]);
  const selectedRegisterPortal: PortalId = 'employer';
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetPhoneOperator, setResetPhoneOperator] = useState<AzOperatorCode>('050');
  const [resetPhone, setResetPhone] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetFieldErrors, setResetFieldErrors] = useState<Record<string, string>>({});
  const [resetStatus, setResetStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [acceptedRules, setAcceptedRules] = useState(false);
  const [acceptedSecurity, setAcceptedSecurity] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const phonePanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showLangMenu) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setShowLangMenu(false);
      }
    };
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [showLangMenu]);

  useEffect(() => {
    if (!showPhoneForm) return;
    const handleOutsidePhoneClick = (e: MouseEvent | TouchEvent) => {
      if (phonePanelRef.current && !phonePanelRef.current.contains(e.target as Node)) {
        setShowPhoneForm(false);
      }
    };
    window.addEventListener('mousedown', handleOutsidePhoneClick);
    window.addEventListener('touchstart', handleOutsidePhoneClick);
    return () => {
      window.removeEventListener('mousedown', handleOutsidePhoneClick);
      window.removeEventListener('touchstart', handleOutsidePhoneClick);
    };
  }, [showPhoneForm]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onBiometricResult = (ev: Event) => {
      const detail = (ev as CustomEvent<{ ok?: boolean; error?: string }>).detail;
      if (!detail?.ok) {
        setErrorMsg(detail?.error || 'Barmaq izi təsdiqi ləğv edildi.');
        return;
      }
      const enrolled = storageGet<{
        identifier?: string;
        fullName?: string;
        phone?: string;
        portal?: PortalId;
      } | null>('worklife_biometric_enrolled_user_v1', null);
      if (!enrolled?.identifier) {
        setErrorMsg('Əvvəlcə elektron poçt və parol ilə bir dəfə daxil olun ki, barmaq izi bağlansın.');
        return;
      }
      void signInWithCredentials({
        identifier: enrolled.identifier,
        fullName: enrolled.fullName,
        phone: enrolled.phone,
        portal: enrolled.portal ?? 'employer',
      });
    };
    window.addEventListener('worklife-biometric-auth', onBiometricResult);
    return () => window.removeEventListener('worklife-biometric-auth', onBiometricResult);
  }, [signInWithCredentials]);

  const allRulesAccepted = acceptedRules && acceptedSecurity;
  const resetPwdRules = evaluatePasswordRules(resetNewPass);

  const handleStandardSubmit = async (
    payload: StandardAuthSubmitPayload
  ): Promise<{ ok: boolean; error?: string; field?: string }> => {
    setErrorMsg(null);
    if (isRegisterMode && !allRulesAccepted) {
      return { ok: false, field: 'consent', error: t('auth.acceptConsentRequired') };
    }

    const cleanId = payload.identifier.trim();
    if (!cleanId || !payload.password) {
      if (isRegisterMode) {
        return {
          ok: false,
          field: !cleanId ? 'identifier' : 'password',
          error: t('auth.loginRequiredError'),
        };
      }
      setErrorMsg(t('auth.loginRequiredError'));
      return { ok: false, error: t('auth.loginRequiredError') };
    }

    if (isRegisterMode) {
      if (!payload.fullName?.trim() || !payload.phone?.trim()) {
        return {
          ok: false,
          field: !payload.fullName?.trim() ? 'firstName' : 'phone',
          error: t('auth.registerValidationError'),
        };
      }
    }

    const res = await signInWithCredentials({
      identifier: cleanId,
      fullName: payload.fullName,
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone,
      whatsappPhone: payload.whatsappPhone,
      whatsappBusinessPhone: payload.whatsappBusinessPhone,
      birthDate: payload.birthDate,
      gender: payload.gender,
      smsVerified: payload.smsVerified,
      workerExperienceYears: payload.workerExperienceYears,
      workerSkills: payload.workerSkills,
      marketCategories: payload.marketCategories,
      ownedPortals: payload.ownedPortals,
      password: payload.password,
      isRegister: isRegisterMode,
      portal: isRegisterMode ? payload.portal : undefined,
    });
    if (!res.ok) {
      if (isRegisterMode) {
        return res;
      }
      setErrorMsg(res.error || t('auth.invalidCredentials'));
    }
    return res;
  };

  const handleDemoLogin = async () => {
    setErrorMsg(null);
    const res = await signInWithCredentials({
      identifier: DEMO_USER_EMAIL,
      fullName: 'Demo İstifadəçi',
      phone: '+994 50 111 22 33',
      portal: 'employer',
      ownedPortals: [...DEMO_UNLOCKED_PORTALS],
    });
    if (!res.ok) {
      setErrorMsg(res.error || t('auth.invalidCredentials'));
    }
  };

  const handleBiometricLogin = async () => {
    setErrorMsg(null);
    if (
      typeof window !== 'undefined' &&
      typeof window.WorkLifeNativeBridge?.requestBiometricSignIn === 'function'
    ) {
      window.WorkLifeNativeBridge.requestBiometricSignIn();
      return;
    }
    const enrolled = storageGet<{
      identifier?: string;
      fullName?: string;
      phone?: string;
      portal?: PortalId;
    } | null>('worklife_biometric_enrolled_user_v1', null);
    if (!enrolled?.identifier) {
      setErrorMsg('Barmaq izi ilə giriş üçün əvvəlcə hesabınıza elektron poçt və parol ilə daxil olun.');
      return;
    }
    await signInWithCredentials({
      identifier: enrolled.identifier,
      fullName: enrolled.fullName,
      phone: enrolled.phone,
      portal: enrolled.portal ?? 'employer',
    });
  };

  const handlePhoneSubmit = (formattedPhone: string, fullName?: string) => {
    setErrorMsg(null);
    const digits = formattedPhone.replace(/\D/g, '');
    void signInWithCredentials({
      identifier: formattedPhone,
      fullName: fullName || `İstifadəçi ${digits.slice(-4)}`,
      phone: formattedPhone,
      portal: 'employer',
      ownedPortals: ['employer'],
    });
  };

  return (
    <div
      data-testid="auth-screen-root"
      className={
        desktopWide
          ? 'w-full flex flex-col justify-between p-5 sm:p-6 bg-transparent'
          : 'min-h-full flex flex-col justify-between p-4 bg-[#F8FAFC] dark:bg-[#0B1120]'
      }
    >
      {onExitPreview && (
        <div
          data-testid="auth-design-preview-banner"
          className="mb-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/50 flex items-center justify-between gap-2"
        >
          <span className="text-[11px] font-extrabold text-amber-800 dark:text-amber-200 truncate">
            Dizayn Önizləməsi: Qeydiyyat Ekranı
          </span>
          <button
            type="button"
            data-testid="auth-exit-preview-btn"
            onClick={onExitPreview}
            className="!min-w-0 !min-h-7 px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300 text-[10.5px] font-black cursor-pointer shrink-0"
          >
            ← Admin Panelə Qayıt
          </button>
        </div>
      )}
      {!desktopWide && (
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <WorkLifeLogo69 dataTestId="auth-logo-69" className="w-9 h-9 shrink-0" />
            <span className="font-display font-extrabold text-base text-slate-900 dark:text-white tracking-tight truncate">
              {t('app.name')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowLangMenu((v) => !v)}
                aria-expanded={showLangMenu}
                aria-label={t('acc.language')}
                className="min-h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-teal-600" />
                <span>{locale.toUpperCase()}</span>
              </button>
              {showLangMenu && (
                <div className="absolute right-0 mt-1 w-32 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg z-40 overflow-hidden">
                  {(['az', 'tr', 'ru', 'en'] as LanguageCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setLocale(code);
                        setShowLangMenu(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs font-bold cursor-pointer ${
                        locale === code
                          ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {code === 'az'
                        ? 'Azərbaycan'
                        : code === 'tr'
                          ? 'Türkçe'
                          : code === 'ru'
                            ? 'Русский'
                            : 'English'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              data-testid="auth-theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={t('acc.theme')}
              className="min-w-9 min-h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shadow-none cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      <div className={desktopWide ? 'w-full' : 'my-auto py-3'}>
        <div
          className={
            desktopWide
              ? 'space-y-5'
              : 'rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-800 shadow-xs p-4 space-y-4'
          }
        >
          {isRegisterMode ? (
            <div
              data-testid="auth-register-hero"
              className={
                desktopWide
                  ? 'px-6 py-4 rounded-xl bg-gradient-to-r from-[#0EA597] via-[#0D9488] to-[#059669] text-white space-y-1 shadow-md shadow-teal-950/30'
                  : 'p-3.5 rounded-2xl bg-gradient-to-br from-teal-600 via-teal-600 to-emerald-600 text-white space-y-1'
              }
            >
              {desktopWide ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/20 text-[10.5px] font-extrabold uppercase tracking-wider">
                    WORKLIFE
                  </span>
                  <span className="text-white/75 text-sm font-bold">•</span>
                  <h1 className="font-display text-xl font-extrabold leading-tight">
                    {t('auth.registerHeading')}
                  </h1>
                </div>
              ) : (
                <>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                    WorkLife
                  </span>
                  <h1 className="font-display text-lg font-extrabold leading-tight">
                    {t('auth.registerHeading')}
                  </h1>
                </>
              )}
              <p className={desktopWide ? 'text-xs text-white/90' : 'text-[11.5px] text-white/90 leading-relaxed'}>
                {t('auth.subtitle')}
              </p>
            </div>
          ) : desktopWide ? (
            <div className="px-5 py-4 rounded-xl bg-gradient-to-r from-[#0EA597] via-[#0D9488] to-[#059669] text-white space-y-1 shadow-md shadow-teal-950/30">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/20 text-[10.5px] font-extrabold uppercase tracking-wider">
                  WORKLIFE
                </span>
                <span className="text-white/75 text-sm font-bold">•</span>
                <h1 className="font-display text-lg font-extrabold leading-tight">
                  {t('auth.welcome')}
                </h1>
              </div>
              <p className="text-xs text-white/90">{t('auth.subtitle')}</p>
            </div>
          ) : (
            <div className="space-y-1">
              <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {t('auth.welcome')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t('auth.subtitle')}
              </p>
            </div>
          )}

          {!isRegisterMode && errorMsg && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          <StandardAuthForm
            key={selectedRegisterPortal}
            isRegisterMode={isRegisterMode}
            desktopWide={desktopWide}
            initialPortal={selectedRegisterPortal}
            phonePrefix={country.phonePrefix}
            acceptedRules={acceptedRules}
            acceptedSecurity={acceptedSecurity}
            onChangeRules={setAcceptedRules}
            onChangeSecurity={setAcceptedSecurity}
            onOpenRulesModal={() => setShowRulesModal(true)}
            onForgotPassword={() => {
              setResetStatus(null);
              setResetFieldErrors({});
              setShowResetModal(true);
            }}
            onToggleMode={() => {
              setErrorMsg(null);
              setIsRegisterMode((v) => !v);
            }}
            onDemoLogin={handleDemoLogin}
            onSubmit={handleStandardSubmit}
          />

          {!isRegisterMode && (
            <>
              <div className="relative py-1 flex items-center">
                <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
                <span className="px-2 text-[10px] font-bold uppercase text-slate-400">{t('common.or')}</span>
                <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  data-testid="auth-biometric-login-btn"
                  onClick={() => void handleBiometricLogin()}
                  className="w-full min-h-10 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-100 text-teal-800 dark:text-teal-200 text-xs font-extrabold flex items-center justify-center gap-2 shadow-none cursor-pointer"
                >
                  <Fingerprint className="w-4 h-4 text-teal-600" />
                  <span>{t('auth.biometricLogin')}</span>
                </button>

                <div ref={phonePanelRef} className="space-y-2">
                  <button
                    type="button"
                    data-testid="auth-continue-phone-btn"
                    onClick={() => setShowPhoneForm((v) => !v)}
                    className="w-full min-h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-2 shadow-none cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5 text-teal-600" />
                    <span>{t('auth.continueWithPhone')}</span>
                  </button>

                  {showPhoneForm && (
                    <PhoneAuthForm
                      phonePrefix={country.phonePrefix}
                      requireConsent={false}
                      acceptedRules={acceptedRules}
                      acceptedSecurity={acceptedSecurity}
                      onError={setErrorMsg}
                      onSubmitPhone={handlePhoneSubmit}
                    />
                  )}
                </div>

                {/* Locked e-Gov authentication methods — visible & disabled until integration */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    data-locked="true"
                    data-testid="auth-asan-login-locked"
                    className="p-2.5 rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-slate-100/80 dark:bg-slate-900/60 text-left opacity-80 cursor-not-allowed flex flex-col gap-0.5"
                  >
                    <span className="flex items-center justify-between gap-1 text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
                      <span className="inline-flex items-center gap-1 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span>ASAN Login</span>
                      </span>
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    </span>
                    <span className="text-[9.5px] font-bold text-amber-700 dark:text-amber-300">
                      {locale === 'en'
                        ? 'Will be activated in future'
                        : locale === 'ru'
                          ? 'Будет активировано в будущем'
                          : locale === 'tr'
                            ? 'Gelecekte aktif edilecek'
                            : 'Gələcəkdə aktiv ediləcək'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    data-locked="true"
                    data-testid="auth-sima-sign-locked"
                    className="p-2.5 rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-slate-100/80 dark:bg-slate-900/60 text-left opacity-80 cursor-not-allowed flex flex-col gap-0.5"
                  >
                    <span className="flex items-center justify-between gap-1 text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
                      <span className="inline-flex items-center gap-1 truncate">
                        <KeyRound className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span>SİMA İmza</span>
                      </span>
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    </span>
                    <span className="text-[9.5px] font-bold text-amber-700 dark:text-amber-300">
                      {locale === 'en'
                        ? 'Will be activated in future'
                        : locale === 'ru'
                          ? 'Будет активировано в будущем'
                          : locale === 'tr'
                            ? 'Gelecekte aktif edilecek'
                            : 'Gələcəkdə aktiv ediləcək'}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="pt-3 space-y-1.5 text-[10px] text-slate-500 dark:text-slate-400">
        <p
          data-testid="auth-rights-reserved"
          className="text-center font-bold text-slate-500 dark:text-slate-400"
        >
          © 2026 WorkLife · {t('auth.rightsReserved')}
        </p>
      </div>

      {showRulesModal && (
        <RulesTermsModal
          acceptedRules={acceptedRules}
          acceptedSecurity={acceptedSecurity}
          onChangeRules={setAcceptedRules}
          onChangeSecurity={setAcceptedSecurity}
          onClose={() => setShowRulesModal(false)}
        />
      )}

      {showResetModal && (
        <ModalSheet
          title="Şifrənin Bərpası"
          icon={<KeyRound className="w-4 h-4 text-teal-600" />}
          onClose={() => setShowResetModal(false)}
        >
          <form
            data-testid="password-reset-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setResetStatus(null);
              const errs: Record<string, string> = {};
              const cleanEmail = resetIdentifier.trim();
              if (!cleanEmail) {
                errs.identifier = 'Elektron poçt ünvanını daxil edin.';
              } else if (!isValidEmailAddress(cleanEmail)) {
                errs.identifier = 'Düzgün elektron poçt ünvanı daxil edin (məs: ad@mail.com).';
              }
              const cleanResetDigits = sanitizeAz7Digits(resetPhone);
              if (cleanResetDigits.length !== 7) {
                errs.phone = 'Qeydiyyatlı mobil nömrə 7 rəqəm olmalıdır (XXX XX XX).';
              }
              const pwdErr = getPasswordValidationError(resetNewPass);
              if (pwdErr) {
                errs.password = pwdErr;
              }
              if (Object.keys(errs).length > 0) {
                setResetFieldErrors(errs);
                return;
              }
              setResetFieldErrors({});

              const formattedResetPhone = `${country.phonePrefix} ${resetPhoneOperator.slice(1)} ${formatAz7Digits(cleanResetDigits)}`;
              const res = await resetPasswordWithPhone({
                identifier: cleanEmail,
                phone: formattedResetPhone,
                newPassword: resetNewPass,
              });
              if (!res.ok) {
                setResetStatus({ type: 'err', text: res.error || 'Şifrə bərpa edilmədi.' });
                return;
              }
              setResetStatus({
                type: 'ok',
                text: 'Şifrəniz uğurla yeniləndi! İndi yeni şifrə ilə daxil ola bilərsiniz.',
              });
              setResetNewPass('');
            }}
            className="space-y-2.5"
          >
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Qeydiyyat zamanı istifadə etdiyiniz elektron poçt və mobil nömrəni təsdiqləyərək yeni şifrə təyin edin.
            </p>
            <div className="space-y-1">
              <label
                htmlFor="reset-identifier-input"
                className="text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                Elektron poçt
              </label>
              <input
                id="reset-identifier-input"
                type="email"
                data-testid="reset-identifier-input"
                value={resetIdentifier}
                onChange={(e) => {
                  setResetIdentifier(e.target.value);
                  setResetFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.identifier;
                    return next;
                  });
                }}
                placeholder="ad@mail.com"
                className={`w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                  resetFieldErrors.identifier
                    ? 'border-rose-500 ring-1 ring-rose-500/40'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              />
              {resetFieldErrors.identifier && (
                <p
                  data-testid="reset-error-identifier"
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400"
                >
                  {resetFieldErrors.identifier}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label
                htmlFor="reset-phone-input"
                className="text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                Qeydiyyatlı mobil nömrə
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Mobil operator"
                  data-testid="reset-phone-operator"
                  value={resetPhoneOperator}
                  onChange={(e) => setResetPhoneOperator(e.target.value as AzOperatorCode)}
                  className="min-h-10 px-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-teal-500 shrink-0"
                >
                  {AZ_PHONE_OPERATORS.map((op) => (
                    <option key={op.code} value={op.code}>
                      {op.code}
                    </option>
                  ))}
                </select>
                <input
                  id="reset-phone-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  data-testid="reset-phone-input"
                  value={resetPhone}
                  onChange={(e) => {
                    setResetPhone(formatAz7Digits(e.target.value));
                    setResetFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.phone;
                      return next;
                    });
                  }}
                  placeholder="XXX XX XX"
                  className={`flex-1 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                    resetFieldErrors.phone
                      ? 'border-rose-500 ring-1 ring-rose-500/40'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                />
              </div>
              {resetFieldErrors.phone && (
                <p
                  data-testid="reset-error-phone"
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400"
                >
                  {resetFieldErrors.phone}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label
                htmlFor="reset-new-password-input"
                className="text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                Yeni şifrə
              </label>
              <input
                id="reset-new-password-input"
                type="password"
                data-testid="reset-new-password-input"
                value={resetNewPass}
                onChange={(e) => {
                  setResetNewPass(e.target.value);
                  setResetFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.password;
                    return next;
                  });
                }}
                placeholder="Yeni şifrə (min. 8 simvol)"
                className={`w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border text-xs outline-none focus:border-teal-500 ${
                  resetFieldErrors.password
                    ? 'border-rose-500 ring-1 ring-rose-500/40'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              />
              <div
                data-testid="reset-password-rules"
                className="grid grid-cols-2 gap-1 pt-0.5 text-[10px] font-semibold"
              >
                {[
                  { ok: resetPwdRules.minLength, label: 'Minimum 8 simvol' },
                  { ok: resetPwdRules.hasUppercase, label: 'Minimum 1 böyük hərf' },
                  { ok: resetPwdRules.hasDigit, label: 'Minimum 1 rəqəm' },
                  { ok: resetPwdRules.hasSymbol, label: 'Minimum 1 simvol' },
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
              {resetFieldErrors.password && (
                <p
                  data-testid="reset-error-password"
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400"
                >
                  {resetFieldErrors.password}
                </p>
              )}
            </div>
            {resetStatus && (
              <p
                role="alert"
                className={`text-[11px] font-semibold ${
                  resetStatus.type === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {resetStatus.text}
              </p>
            )}
            <button
              type="submit"
              data-testid="reset-password-submit-btn"
              className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Yeni Şifrəni Təsdiqlə
            </button>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}
