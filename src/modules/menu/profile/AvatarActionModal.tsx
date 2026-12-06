import { useState } from 'react';
import { Camera, ImagePlus, Trash2, Upload } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

interface AvatarActionModalProps {
  hasAvatar: boolean;
  onPickGallery: () => void;
  onPickCamera: () => void;
  onRemoveAvatar: () => void;
  onClose: () => void;
}

export function AvatarActionModal({
  hasAvatar,
  onPickGallery,
  onPickCamera,
  onRemoveAvatar,
  onClose,
}: AvatarActionModalProps) {
  const { t } = useI18n();
  const [showPhotoSourcePicker, setShowPhotoSourcePicker] = useState(false);

  return (
    <ModalSheet
      title="Profil şəkli"
      icon={<Camera className="w-4 h-4 text-teal-600" />}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <div className="space-y-2.5">
        {!showPhotoSourcePicker ? (
          <>
            <button
              type="button"
              onClick={() => setShowPhotoSourcePicker(true)}
              className="w-full min-h-11 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Profil şəkilini dəyiş</span>
            </button>
            {hasAvatar && (
              <button
                type="button"
                onClick={onRemoveAvatar}
                className="w-full min-h-11 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Profil şəkilini sil</span>
              </button>
            )}
          </>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Şəkil mənbəyini seçin:
            </p>
            <button
              type="button"
              onClick={onPickGallery}
              className="w-full min-h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Qalereyadan</span>
            </button>
            <button
              type="button"
              onClick={onPickCamera}
              className="w-full min-h-11 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Kamera</span>
            </button>
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
