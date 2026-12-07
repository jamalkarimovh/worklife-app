import { ShieldCheck } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

interface RulesTermsModalProps {
  acceptedRules: boolean;
  acceptedSecurity: boolean;
  onChangeRules: (val: boolean) => void;
  onChangeSecurity: (val: boolean) => void;
  onClose: () => void;
}

export function RulesTermsModal({
  acceptedRules,
  acceptedSecurity,
  onChangeRules,
  onChangeSecurity,
  onClose,
}: RulesTermsModalProps) {
  const { t } = useI18n();

  return (
    <ModalSheet
      title={t('auth.rulesModalTitle')}
      icon={<ShieldCheck className="w-4 h-4 text-teal-600" />}
      headerClassName="bg-teal-50/60 dark:bg-teal-950/30"
      panelClassName="border-teal-300 dark:border-teal-800"
      closeLabel={t('common.close')}
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer"
        >
          {t('common.confirm')}
        </button>
      }
    >
      <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            1. WorkLife İş Prinsipi
          </p>
          <p>
            WorkLife İş verən, Usta, Market və Çatdırılma (Kuryer) bölmələrini vahid xəritə
            üzərində birləşdirir. İş elanı təsdiqləndikdə digər istifadəçilərin xəritəsindən gizlənir.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            2. İstifadəçi Qaydaları
          </p>
          <p>
            Bütün istifadəçilər üçün profil şəkli, Kuryer bölməsi üçün isə əlavə olaraq avtomobil
            şəkli, dövlət nömrə nişanı və marka/rəng məlumatları məcburidir.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            3. Təhlükəsizlik Qaydaları
          </p>
          <p>
            Əlaqə nömrələri qorunan proksi kodlarla gizlədilir, dəqiq ünvan yalnız usta qəbul
            edildikdən sonra açılır. Ödənişlər 4 rəqəmli Təhvil PIN-i və QR kod nəzarəti ilə
            təsdiqlənir.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            4. Məxfilik Siyasəti & Hesab Silmə (Google Play)
          </p>
          <p>
            GPS, kamera və ödəniş məlumatları yalnız sifariş icrası üçün istifadə olunur.
            İstifadəçi istənilən vaxt Ayarlar → Gizlilik → Hesabı Sil bölməsindən və ya vebdəki
            /account-deletion səhifəsindən hesabını tam silə bilər.
          </p>
        </div>

        <div
          data-testid="terms-ar-law-section"
          className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-1"
        >
          <p className="font-extrabold text-teal-900 dark:text-teal-200">
            5. Azərbaycan Respublikasının Konstitusiyası və Qanunvericiliyi
          </p>
          <p>
            WorkLife platformasında bütün əmək, xidmət, vergi və kommersiya münasibətləri
            Azərbaycan Respublikasının Konstitusiyası, Mülki Məcəlləsi, Əmək Məcəlləsi və Vergi
            Məcəlləsi çərçivəsində tənzimlənir. Platforma daxilində yalnız qanuni və etik xidmətlər
            icra edilə bilər.
          </p>
        </div>

        <div
          data-testid="terms-anti-fraud-section"
          className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-1"
        >
          <p className="font-extrabold text-rose-900 dark:text-rose-200">
            6. Plagiat (Plaqarizm), Dələduzluq və Saxta Sifarişlərə Qadağa
          </p>
          <p>
            WorkLife markasının, dizaynının, kod bazasının və istifadəçi məzmununun plagiat
            (plaqarizm) yolu ilə təkrarlanması, eləcə də saxta elan, saxta sifariş, dələduzluq,
            kənar manipulyasiya və ödənişdən yayınma halları qəti qadağandır və qanunvericiliyə
            uyğun olaraq hesabın dərhal bloklanması və hüquqi məsuliyyətlə nəticələnir.
          </p>
        </div>

        <div className="space-y-2 pt-1">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedRules}
              onChange={(e) => onChangeRules(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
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
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
              {t('auth.securityAcceptLabel')}
            </span>
          </label>
        </div>
      </div>
    </ModalSheet>
  );
}
