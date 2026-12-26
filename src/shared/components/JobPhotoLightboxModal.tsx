import { useRef, useState, type ChangeEvent } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import { processUploadedImage } from '../utils/imageUpload.ts';

interface JobPhotoLightboxModalProps {
  photos: string[];
  initialIndex?: number;
  title?: string;
  canAddPhoto?: boolean;
  maxPhotos?: number;
  onAddPhoto?: (dataUrl: string) => void;
  onShowError?: (msg: string) => void;
  onClose: () => void;
}

export function JobPhotoLightboxModal({
  photos,
  initialIndex = 0,
  title = 'Elan şəkli',
  canAddPhoto = false,
  maxPhotos = 4,
  onAddPhoto,
  onShowError,
  onClose,
}: JobPhotoLightboxModalProps) {
  const safeInitial = Math.max(0, Math.min(initialIndex, Math.max(0, photos.length - 1)));
  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (photos.length === 0) return null;
  const boundedIndex = Math.max(0, Math.min(activeIndex, photos.length - 1));
  const activeSrc = photos[boundedIndex];
  const remainingSlots = Math.max(0, maxPhotos - photos.length);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onAddPhoto) return;
    setUploading(true);
    try {
      const res = await processUploadedImage(file, { maxDimension: 1080, quality: 0.8 });
      if (!res.ok || !res.dataUrl) {
        onShowError?.(res.error || 'Şəkil yüklənə bilmədi.');
        return;
      }
      onAddPhoto(res.dataUrl);
      setActiveIndex(photos.length);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      data-testid="job-photo-lightbox-modal"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[1200] bg-black/95 flex flex-col justify-between p-3 safe-area-inset"
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between gap-2 text-white shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="text-xs font-extrabold truncate">{title}</p>
          <p className="text-[10.5px] text-white/70 font-mono">
            {boundedIndex + 1} / {photos.length}
          </p>
        </div>
        <button
          type="button"
          data-testid="job-photo-lightbox-close"
          aria-label="Bağla"
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Fullscreen Image */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center my-2"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <button
            type="button"
            data-testid="job-photo-prev-btn"
            aria-label="Əvvəlki şəkil"
            onClick={() =>
              setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length)
            }
            className="absolute left-1 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <img
          src={activeSrc}
          alt={title}
          data-testid="job-photo-lightbox-img"
          className="max-h-full max-w-full object-contain rounded-xl select-none"
        />

        {photos.length > 1 && (
          <button
            type="button"
            data-testid="job-photo-next-btn"
            aria-label="Növbəti şəkil"
            onClick={() => setActiveIndex((idx) => (idx + 1) % photos.length)}
            className="absolute right-1 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom Bar: Thumbnails + Optional "Əlavə şəkil yüklə" button */}
      <div
        className="space-y-2.5 shrink-0 pb-1"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 overflow-x-auto py-0.5">
            {photos.map((src, idx) => (
              <button
                key={`${idx}-${src.slice(0, 14)}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                  idx === boundedIndex
                    ? 'border-amber-400 scale-105'
                    : 'border-white/25 opacity-65 hover:opacity-100'
                }`}
              >
                <img src={src} alt={`${title} ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {canAddPhoto && onAddPhoto && (
          <div className="max-w-sm mx-auto">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              data-testid="job-photo-lightbox-upload-input"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <button
              type="button"
              data-testid="job-photo-lightbox-add-btn"
              disabled={uploading || remainingSlots <= 0}
              onClick={() => fileInputRef.current?.click()}
              className={`w-full min-h-11 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer ${
                remainingSlots > 0
                  ? 'bg-teal-600 hover:bg-teal-500 text-white'
                  : 'bg-white/15 text-white/50 cursor-not-allowed'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              <span>
                {uploading
                  ? 'Yüklənir...'
                  : remainingSlots > 0
                    ? `Əlavə şəkil yüklə (${photos.length}/${maxPhotos})`
                    : `Maksimum ${maxPhotos} şəkil əlavə edilib`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
