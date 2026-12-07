import { useState } from 'react';
import { FileText, Globe, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { ConfirmActionBox } from '../../../shared/components/ConfirmActionBox.tsx';
import { useAuth } from '../../auth/AuthModule.tsx';

interface PrivacyScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function PrivacyScreen({ onBack, onShowToast }: PrivacyScreenProps) {
  const { t } = useI18n();
  const { maskedPhone, deleteAccount } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="p-4 space-y-3.5">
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

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <p className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-teal-600" />
          <span>{t('privacy.protectionTitle')}</span>
        </p>
        <p>{t('privacy.protectionBody', { phone: maskedPhone })}</p>
      </div>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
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
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1 pt-1">
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>{t('privacy.apiLabel')} /api/v1/legal/privacy · /api/v1/legal/terms</span>
        </p>
        <p className="text-[10.5px] text-teal-700 dark:text-teal-300 flex items-center gap-1 font-mono">
          <Globe className="w-3.5 h-3.5 shrink-0" />
          <span>
            {t('privacy.webDeletionLabel')} /account-deletion
          </span>
        </p>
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
    </div>
  );
}
