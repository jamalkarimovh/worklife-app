import { useEffect, useState } from 'react';
import { Bell, BellOff, Check, Globe, MessageSquare, MousePointerClick, Palette, Phone, Vibrate, Volume2 } from 'lucide-react';
import type { LanguageCode } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  loadSoundVibrationSettings,
  saveSoundVibrationSettings,
  type SoundTonePreset,
  type SoundVibrationSettings,
} from '../../../core/soundAndVibration.ts';
import { ADMIN_APP_THEMES, useTheme } from '../../../core/theme.tsx';
import {
  MAP_THEMES,
  loadMapTheme,
  saveMapTheme,
  subscribeMapTheme,
  type MapThemeId,
} from '../../map/mapThemeStore.ts';
import { useOptionalAuth } from '../../auth/AuthContext.tsx';
import {
  isSystemNotificationsEnabled,
  setSystemNotificationsEnabled,
} from '../../../services/systemNotificationBridge.ts';

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'az', label: 'Azərbaycan' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

const SYSTEM_PUSH_COPY: Record<
  LanguageCode,
  {
    title: string;
    descOn: string;
    descOff: string;
    enableBtn: string;
    disableBtn: string;
    enabledToast: string;
    disabledToast: string;
  }
> = {
  az: {
    title: 'Telefon bildiriş paneli',
    descOn: 'Bildirişlər aktivdir — telefonun yuxarı bildiriş panelinə gələcək.',
    descOff: 'Bildirişlər bağlıdır — telefonun bildiriş panelinə bildirim gəlməyəcək.',
    enableBtn: 'Aktiv et',
    disableBtn: 'Bağla',
    enabledToast: 'Telefon bildirişləri aktiv edildi',
    disabledToast: 'Telefon bildirişləri bağlandı',
  },
  tr: {
    title: 'Telefon bildirim paneli',
    descOn: 'Bildirimler aktif — telefonun bildirim paneline iletilecek.',
    descOff: 'Bildirimler kapali — telefonun bildirim paneline bildirim gelmeyecek.',
    enableBtn: 'Aktif et',
    disableBtn: 'Kapat',
    enabledToast: 'Telefon bildirimleri aktif edildi',
    disabledToast: 'Telefon bildirimleri kapatildi',
  },
  ru: {
    title: 'Панель уведомлений телефона',
    descOn: 'Уведомления включены — будут приходить в шторку телефона.',
    descOff: 'Уведомления отключены — в шторку телефона приходить не будут.',
    enableBtn: 'Включить',
    disableBtn: 'Отключить',
    enabledToast: 'Уведомления телефона включены',
    disabledToast: 'Уведомления телефона отключены',
  },
  en: {
    title: 'Phone notification panel',
    descOn: 'Notifications are enabled and will appear in your phone notification drawer.',
    descOff: 'Notifications are muted and will not appear in your phone notification drawer.',
    enableBtn: 'Enable',
    disableBtn: 'Disable',
    enabledToast: 'Phone notifications enabled',
    disabledToast: 'Phone notifications disabled',
  },
};

const SETTINGS_THEME_LOCK_COPY: Record<
  LanguageCode,
  {
    badge: string;
    note: string;
    names: Record<string, string>;
  }
> = {
  az: {
    badge: 'Admin İdarəsi',
    note: 'Tema seçimi yalnız Admin və Super Admin səlahiyyətindədir.',
    names: {
      'midnight-slate': 'Gecə Mat (Tünd)',
      'warm-sand': 'İlıq Gündüz (Açıq)',
      'emerald-nordic': 'Zümrüd Sakit',
      'royal-obsidian': 'Zərif Antrasit',
      'emerald-gold-ivory': 'Zümrüd & Qızılı (Açıq)',
      'titanium-3d-pro': 'Titan 3D Kristal (Premium)',
    },
  },
  tr: {
    badge: 'Yönetici Yetkisi',
    note: 'Tema seçimi yalnızca Admin ve Süper Admin yetkisindedir.',
    names: {
      'midnight-slate': 'Gece Mat (Koyu)',
      'warm-sand': 'Ilık Gündüz (Açık)',
      'emerald-nordic': 'Zümrüt Sakin',
      'royal-obsidian': 'Zarif Antrasit',
      'emerald-gold-ivory': 'Zümrüt & Altın (Açık)',
      'titanium-3d-pro': 'Titanyum 3D Kristal (Premium)',
    },
  },
  ru: {
    badge: 'Админ-доступ',
    note: 'Выбор темы доступен только для Admin и Super Admin.',
    names: {
      'midnight-slate': 'Ночной матовый',
      'warm-sand': 'Тёплый дневной',
      'emerald-nordic': 'Изумрудный',
      'royal-obsidian': 'Графитовый',
      'emerald-gold-ivory': 'Изумруд и Золото',
      'titanium-3d-pro': 'Титан 3D Кристалл (Премиум)',
    },
  },
  en: {
    badge: 'Admin Managed',
    note: 'Theme selection is managed exclusively by Admin and Super Admin.',
    names: {
      'midnight-slate': 'Midnight Matte (Dark)',
      'warm-sand': 'Warm Sand (Light)',
      'emerald-nordic': 'Emerald Nordic',
      'royal-obsidian': 'Royal Obsidian',
      'emerald-gold-ivory': 'Emerald & Gold (Light)',
      'titanium-3d-pro': 'Titanium 3D Crystal (Premium)',
    },
  },
};

interface SettingsScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function SettingsScreen({ onBack, onShowToast }: SettingsScreenProps) {
  const { locale, setLocale, t } = useI18n();
  const auth = useOptionalAuth();
  const { theme, adminAppTheme, applyAdminAppTheme } = useTheme();
  const activeGlobalTheme =
    ADMIN_APP_THEMES.find((item) => item.id === adminAppTheme) ?? ADMIN_APP_THEMES[0];
  const [showThemeGallery, setShowThemeGallery] = useState(false);
  const [activeMapTheme, setActiveMapTheme] = useState<MapThemeId>(() => loadMapTheme());

  useEffect(() => {
    return subscribeMapTheme(() => setActiveMapTheme(loadMapTheme()));
  }, []);
  const [systemPushEnabled, setSystemPushEnabled] = useState<boolean>(() =>
    isSystemNotificationsEnabled()
  );
  const [soundSettings, setSoundSettings] = useState<SoundVibrationSettings>(() =>
    loadSoundVibrationSettings()
  );

  const pushCopy = SYSTEM_PUSH_COPY[locale] ?? SYSTEM_PUSH_COPY.az;
  const themeCopy = SETTINGS_THEME_LOCK_COPY[locale] ?? SETTINGS_THEME_LOCK_COPY.az;
  const activeGlobalThemeLabel = themeCopy.names[activeGlobalTheme.id] ?? activeGlobalTheme.name;

  const updateSoundSetting = (patch: Partial<SoundVibrationSettings>) => {
    const next = saveSoundVibrationSettings({ ...soundSettings, ...patch });
    setSoundSettings(next);
    onShowToast(t('settings.soundSavedToast'));
  };

  const handleToggleSystemPush = (enabled: boolean) => {
    setSystemNotificationsEnabled(enabled);
    setSystemPushEnabled(enabled);
    onShowToast(enabled ? pushCopy.enabledToast : pushCopy.disabledToast);
  };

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

      {/* Item #5: Phone System Notification Panel Enable / Disable */}
      <div
        data-testid="settings-system-notifications-section"
        className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              {systemPushEnabled ? (
                <Bell className="w-4 h-4 text-teal-600 shrink-0" />
              ) : (
                <BellOff className="w-4 h-4 text-rose-500 shrink-0" />
              )}
              <span>{pushCopy.title}</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {systemPushEnabled ? pushCopy.descOn : pushCopy.descOff}
            </p>
          </div>
          <span
            data-testid="settings-push-status-badge"
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
              systemPushEnabled
                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
            }`}
          >
            {systemPushEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="settings-push-enable-btn"
            aria-pressed={systemPushEnabled}
            onClick={() => handleToggleSystemPush(true)}
            className={`min-h-10 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              systemPushEnabled
                ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{pushCopy.enableBtn}</span>
          </button>
          <button
            type="button"
            data-testid="settings-push-disable-btn"
            aria-pressed={!systemPushEnabled}
            onClick={() => handleToggleSystemPush(false)}
            className={`min-h-10 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              !systemPushEnabled
                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <BellOff className="w-3.5 h-3.5" />
            <span>{pushCopy.disableBtn}</span>
          </button>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-2.5">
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

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-teal-600" />
              <span>{t('settings.themeGalleryTitle')}</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {activeGlobalThemeLabel}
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
            {ADMIN_APP_THEMES.map((preset) => {
              const isSelected = adminAppTheme === preset.id;
              const localizedName = themeCopy.names[preset.id] ?? preset.name;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`theme-preset-${preset.id}`}
                  onClick={() => {
                    applyAdminAppTheme(preset.id, auth?.account?.uid || 'user');
                    onShowToast(`${t('settings.themeAppliedToast')}: ${localizedName}`);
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
                        style={{ backgroundColor: preset.accentHex }}
                      />
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-teal-600" />}
                  </div>
                  <p className="text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">
                    {localizedName}
                  </p>
                  {locale === 'az' && (
                    <p className="text-[9.5px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                      {preset.tagline}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4 Map Themes Selector (Synced live with Xəritə) */}
      <div
        data-testid="settings-map-theme-section"
        className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-amber-500" />
              <span>
                {locale === 'en'
                  ? 'Map Theme (4 Styles)'
                  : locale === 'ru'
                    ? 'Тема карты (4 стиля)'
                    : locale === 'tr'
                      ? 'Harita Teması (4 Stil)'
                      : 'Xəritə Teması (4 Tema)'}
              </span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {(MAP_THEMES.find((m) => m.id === activeMapTheme) ?? MAP_THEMES[0]).names[locale] ??
                MAP_THEMES[0].names.az}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {MAP_THEMES.map((preset) => {
            const isSelected = activeMapTheme === preset.id;
            const label = preset.names[locale] ?? preset.names.az;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`settings-map-theme-${preset.id}`}
                aria-pressed={isSelected}
                onClick={() => {
                  saveMapTheme(preset.id);
                  setActiveMapTheme(preset.id);
                  onShowToast(`Xəritə teması tətbiq edildi: ${label}`);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'border-2 border-teal-500 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                }`}
                style={{ backgroundColor: preset.bgHex }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/60"
                      style={{ backgroundColor: preset.roadHex }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/60"
                      style={{ backgroundColor: preset.accentHex }}
                    />
                  </div>
                  {isSelected && (
                    <Check
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: preset.accentHex }}
                    />
                  )}
                </div>
                <p
                  className={`text-[11px] font-extrabold leading-tight ${
                    preset.isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {label}
                </p>
                {locale === 'az' && (
                  <p
                    className={`text-[9.5px] line-clamp-2 leading-snug ${
                      preset.isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {preset.taglineAz}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sound & Vibration Settings */}
      <div
        data-testid="settings-sound-vibration-section"
        className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-3"
      >
        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Volume2 className="w-4 h-4 text-teal-600" />
          <span>{t('settings.soundVibrationTitle')}</span>
        </p>

        <div className="space-y-2">
          {(
            [
              {
                key: 'messagesEnabled' as const,
                testId: 'toggle-sound-messages',
                label: t('settings.soundMessages'),
                icon: MessageSquare,
              },
              {
                key: 'notificationsEnabled' as const,
                testId: 'toggle-sound-notifications',
                label: t('settings.soundNotifications'),
                icon: Bell,
              },
              {
                key: 'buttonsEnabled' as const,
                testId: 'toggle-sound-buttons',
                label: t('settings.soundButtons'),
                icon: MousePointerClick,
              },
              {
                key: 'callsEnabled' as const,
                testId: 'toggle-sound-calls',
                label: t('settings.soundCalls'),
                icon: Phone,
              },
              {
                key: 'vibrationEnabled' as const,
                testId: 'toggle-vibration',
                label: t('settings.vibration'),
                icon: Vibrate,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const enabled = soundSettings[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
              >
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>{item.label}</span>
                </span>
                <button
                  type="button"
                  data-testid={item.testId}
                  aria-pressed={enabled}
                  onClick={() => updateSoundSetting({ [item.key]: !enabled })}
                  className={`min-h-7 px-3 rounded-lg text-[10.5px] font-extrabold transition-colors cursor-pointer ${
                    enabled
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {enabled ? 'ON' : 'OFF'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="space-y-1.5 pt-1">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('settings.soundToneLabel')}
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'soft_click' as SoundTonePreset, label: t('settings.toneSoftClick') },
                { id: 'crisp_key' as SoundTonePreset, label: t('settings.toneCrispKey') },
                { id: 'chime' as SoundTonePreset, label: t('settings.toneChime') },
              ] as const
            ).map((tone) => (
              <button
                key={tone.id}
                type="button"
                data-testid={`sound-tone-${tone.id}`}
                onClick={() => updateSoundSetting({ buttonTone: tone.id })}
                className={`min-h-8 px-2 rounded-xl text-[10.5px] font-bold border cursor-pointer ${
                  soundSettings.buttonTone === tone.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {tone.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
