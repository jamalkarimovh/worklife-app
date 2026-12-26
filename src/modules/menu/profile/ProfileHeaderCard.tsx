import { Camera, Mail, Phone, Star, User } from 'lucide-react';
import { type PublicUserAccount, isSafeImageUrl } from '../../../core/security.ts';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';

interface ProfileHeaderCardProps {
  account: PublicUserAccount;
  activePortal: PortalId;
  maskedPhone: string;
  contactPhone?: string;
  whatsappPhone?: string;
  whatsappBusinessPhone?: string;
  email: string;
  copiedId: boolean;
  completedJobsOverride?: number;
  onOpenAvatarModal: () => void;
  onCopyIdCode: () => void;
}

export function ProfileHeaderCard({
  account,
  maskedPhone,
  contactPhone,
  whatsappPhone,
  whatsappBusinessPhone,
  email,
  completedJobsOverride,
  onOpenAvatarModal,
}: ProfileHeaderCardProps) {
  const { t, locale } = useI18n();
  const safeAvatar = isSafeImageUrl(account.avatarUrl) ? account.avatarUrl : undefined;
  const rawPhone = (contactPhone || maskedPhone || '').trim();
  const rawWhatsapp = (whatsappPhone || '').trim();
  const rawWhatsappBusiness = (whatsappBusinessPhone || '').trim();
  const rawEmail = (email || '').trim();

  const safePhone = rawPhone.includes('@') ? '' : rawPhone;
  const safeWhatsapp = rawWhatsapp.includes('@') ? '' : rawWhatsapp;
  const safeWhatsappBusiness = rawWhatsappBusiness.includes('@') ? '' : rawWhatsappBusiness;
  const safeEmail = rawEmail.includes('@')
    ? rawEmail
    : rawPhone.includes('@')
      ? rawPhone
      : '';

  const notSetLabel =
    locale === 'en'
      ? 'Not set'
      : locale === 'ru'
        ? 'Не указан'
        : locale === 'tr'
          ? 'Belirtilmedi'
          : 'Qeyd edilməyib';

  const displayPhone = safePhone || notSetLabel;
  const displayWhatsapp = safeWhatsapp || safePhone || notSetLabel;
  const displayWhatsappBusiness = safeWhatsappBusiness || notSetLabel;
  const displayEmail = safeEmail || notSetLabel;
  const statusLabel = account.accountStatus === 'active' ? 'Aktiv' : 'Məhdud';

  return (
    <div
      data-testid="profile-info-card"
      className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200/90 dark:border-slate-800/90 space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* 1. Profil şəkli */}
          <button
            type="button"
            onClick={onOpenAvatarModal}
            aria-label="Profil şəkli əməliyyatları"
            className="relative group w-12 h-12 rounded-2xl bg-teal-600/10 border border-teal-500/30 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
          >
            {safeAvatar ? (
              <img
                src={safeAvatar}
                alt={account.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-6 h-6 text-teal-600" />
            )}
            <span className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
              <Camera className="w-4 h-4" />
            </span>
          </button>

          {/* Ad, soyad -> ID */}
          <div className="min-w-0 flex-1">
            <p
              data-testid="profile-card-fullname"
              className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate"
            >
              {account.displayName}
            </p>
            <p
              data-testid="profile-card-id"
              className="font-mono text-[10.5px] font-extrabold text-slate-600 dark:text-slate-300 mt-0.5"
            >
              ID: {account.userIdCode ?? '--------'}
            </p>
          </div>
        </div>

        {/* 10. Ulduz qiymətləndirməsi */}
        <span
          data-testid="profile-card-rating"
          className="px-2 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold inline-flex items-center gap-1 shrink-0"
        >
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{account.rating.toFixed(1)}</span>
        </span>
      </div>

      {/* Strictly separated full-width contact rows: Mobil nömrə -> WhatsApp -> Gmail */}
      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div
          data-testid="profile-card-phone"
          className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]"
        >
          <span className="text-slate-500 dark:text-slate-400 font-bold inline-flex items-center gap-1.5 shrink-0">
            <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Mobil nömrə</span>
          </span>
          <span className="font-mono font-bold text-slate-800 dark:text-slate-100 break-all text-right">
            {displayPhone}
          </span>
        </div>

        <div
          data-testid="profile-card-whatsapp"
          className="px-2.5 py-1.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/60 flex items-center justify-between gap-2 text-[11px]"
        >
          <span className="text-emerald-700 dark:text-emerald-400 font-bold inline-flex items-center gap-1.5 shrink-0">
            <svg
              data-testid="profile-card-whatsapp-icon"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
            >
              <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.76.46 3.48 1.34 5L2 22l5.15-1.35a9.96 9.96 0 0 0 4.88 1.27h.01c5.52 0 10-4.48 10-10S17.55 2 12.03 2zm5.82 14.12c-.25.7-1.45 1.34-2 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.05-4.42-5.2-4.63-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.82-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.61.86 2.11.94 2.26.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.79 1.3 1.7 2.11 1.17 1.04 2.16 1.37 2.46 1.52.31.15.49.13.67-.08.18-.2.77-.9.98-1.21.2-.3.41-.25.69-.15.28.1 1.78.84 2.09.99.3.15.51.23.58.36.08.13.08.74-.17 1.44z" />
            </svg>
            <span>WhatsApp</span>
          </span>
          <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300 break-all text-right">
            {displayWhatsapp}
          </span>
        </div>

        <div
          data-testid="profile-card-whatsapp-business"
          className="px-2.5 py-1.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200/70 dark:border-teal-900/60 flex items-center justify-between gap-2 text-[11px]"
        >
          <span className="text-teal-700 dark:text-teal-300 font-bold inline-flex items-center gap-1.5 shrink-0">
            <svg
              data-testid="profile-card-whatsapp-business-icon"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0"
            >
              <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.76.46 3.48 1.34 5L2 22l5.15-1.35a9.96 9.96 0 0 0 4.88 1.27h.01c5.52 0 10-4.48 10-10S17.55 2 12.03 2zm-2.4 5.9h3.1c1.38 0 2.27.68 2.27 1.85 0 .74-.38 1.34-1.03 1.62.82.22 1.33.86 1.33 1.74 0 1.33-1.03 2.13-2.59 2.13H9.63V7.9zm1.72 1.35v1.6h1.16c.48 0 .76-.28.76-.8 0-.52-.28-.8-.76-.8h-1.16zm0 2.9v1.74h1.29c.57 0 .9-.3.9-.87 0-.57-.33-.87-.9-.87h-1.29z" />
            </svg>
            <span>WhatsApp Business</span>
          </span>
          <span className="font-mono font-bold text-teal-800 dark:text-teal-200 break-all text-right">
            {displayWhatsappBusiness}
          </span>
        </div>

        <div
          data-testid="profile-card-email"
          className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]"
        >
          <span className="text-slate-500 dark:text-slate-400 font-bold inline-flex items-center gap-1.5 shrink-0">
            <Mail className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>Gmail</span>
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-100 break-all text-right">
            {displayEmail}
          </span>
        </div>
      </div>

      {/* 6. Tamamlanmış iş | 7. Paket | 8. Status */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
        <div>
          <p
            data-testid="profile-card-completed-jobs"
            className="font-mono text-sm font-extrabold text-slate-900 dark:text-white"
          >
            {completedJobsOverride ?? account.completedJobs}
          </p>
          <p className="text-[10px] text-slate-500">{t('profile.completedJobs')}</p>
        </div>
        <div>
          <p
            data-testid="profile-card-package"
            className="text-[11px] font-extrabold text-teal-600 dark:text-teal-400 leading-tight"
          >
            Gələcəkdə aktiv olacaq
          </p>
          <p className="text-[10px] text-slate-500">Paket</p>
        </div>
        <div>
          <p
            data-testid="profile-card-status"
            className="font-mono text-sm font-extrabold text-indigo-600 dark:text-indigo-400"
          >
            {statusLabel}
          </p>
          <p className="text-[10px] text-slate-500">Status</p>
        </div>
      </div>
    </div>
  );
}
