import { useState } from 'react';
import { Check, Globe, Moon, Palette, Sun } from 'lucide-react';
import type { LanguageCode } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { THEME_PRESETS, useTheme } from '../../../core/theme.tsx';

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'az', label: 'Azərbaycan' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

interface SettingsScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function SettingsScreen({ onBack, onShowToast }: SettingsScreenProps) {
  const { locale, setLocale, t } = useI18n();
  const { theme, toggleTheme, themePreset, setThemePreset } = useTheme();
  const [showThemeGallery, setShowThemeGallery] = useState(false);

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
        <div className="grid grid-cols-2 gap-1.5">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              data-testid={`lang-option-${opt.code}`}
              onClick={() => {
                setLocale(opt.code);
                onShowToast(`${t('settings.langChangedToast')}: ${opt.label}`);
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
            {theme === 'dark' ? t('settings.darkModeLabel') : t('settings.lightModeLabel')}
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

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-teal-600" />
              <span>{t('settings.themeGalleryTitle')}</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t(`theme.preset.${themePreset}.name`)}
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-theme-btn"
            onClick={() => setShowThemeGallery((v) => !v)}
            className="min-h-9 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{t('settings.themeBtn')}</span>
          </button>
        </div>

        {showThemeGallery && (
          <div
            data-testid="settings-theme-gallery"
            className="grid grid-cols-2 gap-2 pt-1"
          >
            {THEME_PRESETS.map((preset) => {
              const isSelected = themePreset === preset.id;
              const presetName = t(`theme.preset.${preset.id}.name`);
              const presetDesc = t(`theme.preset.${preset.id}.desc`);
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`theme-preset-${preset.id}`}
                  onClick={() => {
                    setThemePreset(preset.id);
                    onShowToast(`${t('settings.themeAppliedToast')}: ${presetName}`);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'border-2 border-slate-900 dark:border-white shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                  }`}
                  style={{ backgroundColor: theme === 'dark' ? undefined : preset.surfaceTintHex }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <span
                        className="w-4 h-4 rounded-full border border-white/60 shadow-2xs"
                        style={{ backgroundColor: preset.primaryHex }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-white/60"
                        style={{ backgroundColor: preset.strongHex }}
                      />
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-teal-600" />}
                  </div>
                  <p className="text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">
                    {presetName}
                  </p>
                  <p className="text-[9.5px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                    {presetDesc}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
