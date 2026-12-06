import { Check, Globe, Moon, Sun } from 'lucide-react';
import type { LanguageCode } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { useTheme } from '../../../core/theme.tsx';

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'az', label: 'Azərbaycan' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

interface SettingsScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function SettingsScreen({ onBack, onShowToast }: SettingsScreenProps) {
  const { locale, setLocale, t } = useI18n();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="p-4 space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
      >
        {t('acc.backToHub')}
      </button>

      <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
        {t('acc.settings')}
      </h1>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2.5">
        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Globe className="w-4 h-4 text-teal-600" />
          <span>{t('acc.language')}</span>
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                setLocale(opt.code);
                onShowToast(`Dil dəyişdirildi: ${opt.label}`);
              }}
              className={`min-h-10 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                locale === opt.code
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <span>{opt.label}</span>
              {locale === opt.code && <Check className="w-3 h-3" />}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold text-slate-900 dark:text-white">{t('acc.theme')}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {theme === 'dark' ? 'Gecə rejimi (Dark)' : 'Gündüz rejimi (Light)'}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="min-h-9 px-3.5 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </div>
  );
}
