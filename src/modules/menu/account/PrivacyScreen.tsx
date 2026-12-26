import { useState } from 'react';
import { ChevronRight, ExternalLink, FileText, Globe, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { ConfirmActionBox } from '../../../shared/components/ConfirmActionBox.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { useAuth } from '../../auth/AuthModule.tsx';

interface PrivacyScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

type LegalDocId = 'privacy' | 'terms' | 'deletion';

const LEGAL_DOCUMENTS: Record<
  LegalDocId,
  { title: string; path: string; sections: Array<{ heading: string; body: string }> }
> = {
  privacy: {
    title: 'Məxfilik Siyasəti (Privacy Policy)',
    path: 'https://worklife-app.onrender.com/api/v1/legal/privacy',
    sections: [
      {
        heading: '1. Toplanan məlumatlar',
        body: 'WorkLife yalnız xidmətin göstərilməsi üçün zəruri olan məlumatları toplayır: ad, telefon nömrəsi, e-poçt ünvanı, xəritə üzərində ünvan koordinatları və sifariş tarixçəsi.',
      },
      {
        heading: '2. Nömrə və ünvan məxfiliyi',
        body: 'İşsahibinin dəqiq ünvanı və əlaqə vasitələri yalnız təsdiqlənmiş ustaya göstərilir. İctimai xəritədə təxmini rayon nöqtəsi əks olunur.',
      },
      {
        heading: '3. Məlumatların saxlanması və qorunması',
        body: 'Şifrələr kriptoqrafik heş (PBKDF2/SHA-256) ilə saxlanılır. İstifadəçi istənilən vaxt hesabını və bütün şəxsi məlumatlarını silə bilər.',
      },
    ],
  },
  terms: {
    title: 'İstifadə Şərtləri (Terms of Use)',
    path: 'https://worklife-app.onrender.com/api/v1/legal/terms',
    sections: [
      {
        heading: '1. Platformanın təyinatı',
        body: 'WorkLife işsahibləri, peşəkar ustalar, tikinti-təmir marketləri və çatdırılma kuryerlərini vahid rəqəmsal mühitdə birləşdirir.',
      },
      {
        heading: '2. Escrow və PIN təhvil qaydaları',
        body: 'Kartla ödənilən sifarişlərdə məbləğ təhlükəsiz Escrow blokunda saxlanılır və iş tamamlandıqda 4 rəqəmli təhvil PIN-i ilə ustanın hesabına köçürülür.',
      },
      {
        heading: '3. Məsuliyyət və davranış qaydaları',
        body: 'İstifadəçilər düzgün elan məlumatları təqdim etməli, saxta sifariş və ya təhqiramiz mesaj göndərməməlidirlər.',
      },
    ],
  },
  deletion: {
    title: 'Hesab Silinməsi Qaydaları',
    path: 'https://worklife-app.onrender.com/account-deletion',
    sections: [
      {
        heading: '1. Tətbiq içi dərhal silmə',
        body: 'Bu səhifənin aşağısındakı "Hesabı sil" düyməsi ilə profil məlumatlarınız, lokal sessiyanız və giriş qeydləriniz dərhal silinir.',
      },
      {
        heading: '2. Web sorğusu ilə silmə',
        body: 'Tətbiqə daxil ola bilmirsinizsə, rəsmi /account-deletion səhifəsi və ya dəstək xətti (+994 XX XXX XX XX) vasitəsilə silinmə sorğusu göndərə bilərsiniz.',
      },
    ],
  },
};

export function PrivacyScreen({ onBack, onShowToast }: PrivacyScreenProps) {
  const { t, locale } = useI18n();
  const { maskedPhone, deleteAccount } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [openLegalDoc, setOpenLegalDoc] = useState<LegalDocId | null>(null);

  const activeDoc = openLegalDoc ? LEGAL_DOCUMENTS[openLegalDoc] : null;
  const privacyDocBtnLabel =
    locale === 'en'
      ? 'Privacy Policy'
      : locale === 'ru'
        ? 'Политика конфиденциальности'
        : locale === 'tr'
          ? 'Gizlilik Politikası'
          : 'Məxfilik Siyasəti';
  const termsDocBtnLabel =
    locale === 'en'
      ? 'Terms of Service'
      : locale === 'ru'
        ? 'Условия использования'
        : locale === 'tr'
          ? 'Kullanım Koşulları'
          : 'İstifadə Şərtləri';

  return (
    <div className="p-4 lg:px-6 lg:py-4 space-y-3.5">
      <button
        type="button"
        onClick={onBack}
        className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
      >
        {t('acc.backToHub')}
      </button>

      <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
        {t('acc.privacy')}
      </h1>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <p className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-teal-600" />
          <span>{t('privacy.protectionTitle')}</span>
        </p>
        <p>{t('privacy.protectionBody', { phone: maskedPhone })}</p>
      </div>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
        <p className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span>{t('privacy.playComplianceTitle')}</span>
        </p>
        <ul className="list-disc pl-4 space-y-1">
          <li>
            <strong>{t('privacy.gpsLabel')}</strong> {t('privacy.gpsBody')}
          </li>
          <li>
            <strong>{t('privacy.cameraLabel')}</strong> {t('privacy.cameraBody')}
          </li>
          <li>
            <strong>{t('privacy.financeLabel')}</strong> {t('privacy.financeBody')}
          </li>
          <li>
            <strong>{t('privacy.lawLabel')}</strong> {t('privacy.lawBody')}
          </li>
        </ul>

        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            data-testid="privacy-open-policy-btn"
            onClick={() => setOpenLegalDoc('privacy')}
            className="w-full min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/30 border border-slate-200 dark:border-slate-700 text-left flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200">
              <FileText className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>{privacyDocBtnLabel} (/api/v1/legal/privacy)</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            data-testid="privacy-open-terms-btn"
            onClick={() => setOpenLegalDoc('terms')}
            className="w-full min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 border border-slate-200 dark:border-slate-700 text-left flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200">
              <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>{termsDocBtnLabel} (/api/v1/legal/terms)</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            data-testid="privacy-open-deletion-info-btn"
            onClick={() => setOpenLegalDoc('deletion')}
            className="w-full min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-slate-200 dark:border-slate-700 text-left flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-300 font-mono">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>{t('privacy.webDeletionLabel')} /account-deletion</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800 space-y-2.5">
        <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200">{t('privacy.dangerZone')}</p>
        {confirmDelete ? (
          <ConfirmActionBox
            promptText={t('privacy.confirmDeletePrompt')}
            confirmText={t('privacy.confirmDeleteBtn')}
            cancelText={t('common.cancel')}
            confirmTestId="confirm-delete-account-btn"
            onConfirm={() => {
              deleteAccount();
              onShowToast(t('privacy.deletedToast'));
            }}
            onCancel={() => setConfirmDelete(false)}
          />
        ) : (
          <button
            type="button"
            data-testid="delete-account-trigger-btn"
            onClick={() => setConfirmDelete(true)}
            className="w-full min-h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('acc.deleteAccount')}</span>
          </button>
        )}
      </div>

      {activeDoc && (
        <ModalSheet
          title={activeDoc.title}
          icon={<FileText className="w-4 h-4 text-teal-600" />}
          closeLabel={t('common.close')}
          onClose={() => setOpenLegalDoc(null)}
          footer={
            <a
              href={activeDoc.path}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Brauzerdə rəsmi səhifəni aç</span>
            </a>
          }
        >
          <div data-testid="privacy-legal-modal" className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
            {activeDoc.sections.map((sec) => (
              <div key={sec.heading} className="space-y-1">
                <p className="font-extrabold text-slate-900 dark:text-white">{sec.heading}</p>
                <p className="leading-relaxed text-[11.5px]">{sec.body}</p>
              </div>
            ))}
          </div>
        </ModalSheet>
      )}
    </div>
  );
}
