import { useEffect, useRef, useState } from 'react';
import { BookOpen, Globe, Moon, Phone, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { WorkLifeLogo69 } from '../../components/ui/WorkLifeLogo69.tsx';
import { getActiveCountry, type LanguageCode } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useTheme } from '../../core/theme.tsx';
import { useAuth } from './AuthContext.tsx';
import { GmailConsentModal } from './components/GmailConsentModal.tsx';
import { PhoneAuthForm } from './components/PhoneAuthForm.tsx';
import { RulesTermsModal } from './components/RulesTermsModal.tsx';
import { StandardAuthForm } from './components/StandardAuthForm.tsx';

export function AuthScreen() {
  const { signInWithCredentials } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const country = getActiveCountry('AZ');

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [pendingGmailStep, setPendingGmailStep] = useState(false);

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

  const allRulesAccepted = acceptedRules && acceptedSecurity;

  const handleStandardSubmit = async (payload: {
    identifier: string;
    password: string;
    fullName?: string;
    phone?: string;
  }) => {
    setErrorMsg(null);
    if (!allRulesAccepted) {
      setErrorMsg(t('auth.acceptConsentRequired'));
      return;
    }

    const cleanId = payload.identifier.trim();
    if (!cleanId || !payload.password) {
      setErrorMsg(t('auth.loginRequiredError'));
      return;
    }

    if (isRegisterMode) {
      if (!payload.fullName?.trim() || !payload.phone?.trim() || payload.password.length < 4) {
        setErrorMsg(t('auth.registerValidationError'));
        return;
      }
    }

    const res = await signInWithCredentials({
      identifier: cleanId,
      fullName: payload.fullName,
      phone: payload.phone,
      password: payload.password,
      isRegister: isRegisterMode,
    });
    if (!res.ok) {
      setErrorMsg(res.error || t('auth.invalidCredentials'));
    }
  };

  const handleDemoQuickSignIn = async () => {
    setErrorMsg(null);
    setAcceptedRules(true);
    setAcceptedSecurity(true);
    await signInWithCredentials({
      identifier: 'elvin@worklife.az',
      fullName: 'Elvin Məmmədov',
    });
  };

  const handleGmailClick = () => {
    setErrorMsg(null);
    if (allRulesAccepted) {
      void signInWithCredentials({
        identifier: 'hesab@gmail.com',
        fullName: 'WorkLife Gmail İstifadəçi',
        portal: 'employer',
      });
      return;
    }
    setPendingGmailStep(true);
  };

  const handlePhoneSubmit = (formattedPhone: string) => {
    setErrorMsg(null);
    void signInWithCredentials({
      identifier: formattedPhone,
      fullName: 'Mobil İstifadəçi',
      phone: formattedPhone,
      portal: 'worker',
    });
  };

  return (
    <div className="min-h-full flex flex-col justify-between p-4 bg-[#F8FAFC] dark:bg-[#0B1120]">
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

      <div className="my-auto py-3">
        <div className="rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-800 shadow-xs p-4 space-y-4">
          <div className="space-y-1">
            <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {isRegisterMode ? t('auth.registerHeading') : t('auth.welcome')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('auth.subtitle')}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          <StandardAuthForm
            isRegisterMode={isRegisterMode}
            phonePrefix={country.phonePrefix}
            acceptedRules={acceptedRules}
            acceptedSecurity={acceptedSecurity}
            onChangeRules={setAcceptedRules}
            onChangeSecurity={setAcceptedSecurity}
            onToggleMode={() => {
              setErrorMsg(null);
              setIsRegisterMode((v) => !v);
            }}
            onSubmit={handleStandardSubmit}
          />

          <button
            type="button"
            onClick={() => void handleDemoQuickSignIn()}
            className="w-full min-h-10 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-100/70 text-teal-800 dark:text-teal-200 text-xs font-bold flex items-center justify-center gap-1.5 shadow-none cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('auth.demoQuickBtn')}</span>
          </button>

          <div className="relative py-1 flex items-center">
            <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
            <span className="px-2 text-[10px] font-bold uppercase text-slate-400">{t('common.or')}</span>
            <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleGmailClick}
              className="w-full min-h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-2 shadow-none cursor-pointer"
            >
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                G
              </span>
              <span>{t('auth.continueWithGmail')}</span>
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
                  acceptedRules={acceptedRules}
                  acceptedSecurity={acceptedSecurity}
                  onError={setErrorMsg}
                  onSubmitPhone={handlePhoneSubmit}
                />
              )}
            </div>
          </div>

          {/* Dedicated Rules Section placed directly below "Mobil nömrə ilə davam et" */}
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
                {allRulesAccepted ? t('auth.rulesAcceptedTag') : t('auth.rulesPreviewTag')}
              </span>
            </div>
            <button
              type="button"
              data-testid="auth-open-rules-btn"
              onClick={() => setShowRulesModal(true)}
              className="w-full min-h-9 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center shadow-none cursor-pointer"
            >
              {t('auth.rulesModalTitle')}
            </button>
          </div>
        </div>
      </div>

      <div className="pt-3 space-y-1.5 text-[10px] text-slate-500 dark:text-slate-400">
        <div
          data-testid="auth-bottom-security-note"
          className="flex items-center justify-center gap-1.5"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
          <span className="text-center font-semibold">{t('auth.securityNote')}</span>
        </div>
        <p
          data-testid="auth-rights-reserved"
          className="text-center font-bold text-slate-500 dark:text-slate-400"
        >
          © 2026 WorkLife · {t('auth.rightsReserved')}
        </p>
      </div>

      {pendingGmailStep && (
        <GmailConsentModal
          acceptedRules={acceptedRules}
          acceptedSecurity={acceptedSecurity}
          onChangeRules={setAcceptedRules}
          onChangeSecurity={setAcceptedSecurity}
          onOpenRulesModal={() => setShowRulesModal(true)}
          onConfirm={(gmailAddress) => {
            setPendingGmailStep(false);
            void signInWithCredentials({
              identifier: gmailAddress,
              fullName: 'WorkLife Gmail İstifadəçi',
              portal: 'employer',
            });
          }}
          onClose={() => setPendingGmailStep(false)}
        />
      )}

      {showRulesModal && (
        <RulesTermsModal
          acceptedRules={acceptedRules}
          acceptedSecurity={acceptedSecurity}
          onChangeRules={setAcceptedRules}
          onChangeSecurity={setAcceptedSecurity}
          onClose={() => setShowRulesModal(false)}
        />
      )}
    </div>
  );
}
