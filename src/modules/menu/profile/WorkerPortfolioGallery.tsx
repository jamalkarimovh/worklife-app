import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Images, Trash2, X } from 'lucide-react';
import { storageGet, storageSet } from '../../../core/storage.ts';
import { notifyStateChange, subscribeWorkLifeState } from '../../../services/worklifeStore.ts';
import { processUploadedImage } from '../../../shared/utils/imageUpload.ts';

export const WORKER_PORTFOLIO_KEY = 'worklife_worker_portfolio_v1';
export const MAX_WORKER_PORTFOLIO_PHOTOS = 30;

export interface WorkerPortfolioPhoto {
  id: string;
  dataUrl: string;
  caption?: string;
  createdAtIso: string;
}

type PortfolioMap = Record<string, WorkerPortfolioPhoto[]>;

function loadPortfolioMap(): PortfolioMap {
  const raw = storageGet<unknown>(WORKER_PORTFOLIO_KEY, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw as PortfolioMap;
}

export function loadWorkerPortfolioPhotos(uid: string): WorkerPortfolioPhoto[] {
  if (!uid) return [];
  const list = loadPortfolioMap()[uid];
  return Array.isArray(list) ? list : [];
}

export function saveWorkerPortfolioPhotos(uid: string, photos: WorkerPortfolioPhoto[]): boolean {
  if (!uid) return false;
  try {
    const map = loadPortfolioMap();
    map[uid] = photos.slice(0, MAX_WORKER_PORTFOLIO_PHOTOS);
    storageSet(WORKER_PORTFOLIO_KEY, map);
    notifyStateChange();
    return true;
  } catch {
    return false;
  }
}

interface WorkerPortfolioGalleryProps {
  uid: string;
  editable?: boolean;
  onShowToast?: (msg: string) => void;
}

export function WorkerPortfolioGallery({
  uid,
  editable = true,
  onShowToast,
}: WorkerPortfolioGalleryProps) {
  const [photos, setPhotos] = useState<WorkerPortfolioPhoto[]>(() => loadWorkerPortfolioPhotos(uid));
  const [uploading, setUploading] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<WorkerPortfolioPhoto | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setPhotos(loadWorkerPortfolioPhotos(uid));
    });
  }, [uid]);

  const remaining = Math.max(0, MAX_WORKER_PORTFOLIO_PHOTOS - photos.length);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    if (remaining <= 0) {
      onShowToast?.(`Maksimum ${MAX_WORKER_PORTFOLIO_PHOTOS} şəkil əlavə edə bilərsiniz.`);
      return;
    }

    const imageOnlyFiles = selectedFiles.filter((f) => f.type.startsWith('image/'));
    if (imageOnlyFiles.length === 0) {
      onShowToast?.('Yalnız şəkil faylları (JPG, PNG, WEBP) əlavə etmək mümkündür.');
      return;
    }

    if (imageOnlyFiles.length < selectedFiles.length) {
      onShowToast?.('Video və ya digər fayllar buraxıldı — yalnız şəkillər qəbul olunur.');
    }

    const filesToProcess = imageOnlyFiles.slice(0, remaining);
    if (imageOnlyFiles.length > remaining) {
      onShowToast?.(
        `Maksimum limit ${MAX_WORKER_PORTFOLIO_PHOTOS} şəkildir — ilk ${remaining} şəkil əlavə edilir.`
      );
    }

    setUploading(true);
    try {
      const added: WorkerPortfolioPhoto[] = [];
      for (const file of filesToProcess) {
        const res = await processUploadedImage(file, { maxDimension: 960, quality: 0.72 });
        if (res.ok && res.dataUrl) {
          added.push({
            id: `wphoto_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            dataUrl: res.dataUrl,
            createdAtIso: new Date().toISOString(),
          });
        } else if (res.error) {
          onShowToast?.(res.error);
        }
      }

      if (added.length === 0) return;

      const next = [...photos, ...added].slice(0, MAX_WORKER_PORTFOLIO_PHOTOS);
      const saved = saveWorkerPortfolioPhotos(uid, next);
      if (saved) {
        setPhotos(next);
        onShowToast?.(`${added.length} şəkil portfelə əlavə edildi (${next.length}/${MAX_WORKER_PORTFOLIO_PHOTOS}).`);
      } else {
        onShowToast?.('Yaddaş doludur — daha kiçik şəkil seçin və ya köhnə şəkilləri silin.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = (id: string) => {
    const next = photos.filter((p) => p.id !== id);
    const saved = saveWorkerPortfolioPhotos(uid, next);
    if (saved) {
      setPhotos(next);
      if (previewPhoto?.id === id) setPreviewPhoto(null);
      onShowToast?.('Şəkil portfeldən silindi.');
    }
  };

  if (!editable && photos.length === 0) {
    return null;
  }

  return (
    <section
      data-testid="worker-portfolio-gallery"
      className="p-4 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-400/35 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
            <Images className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
              Gördüyüm İşlər · Foto Portfel
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Yalnız şəkillər (JPG, PNG, WEBP) · maksimum {MAX_WORKER_PORTFOLIO_PHOTOS} ədəd
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            data-testid="worker-portfolio-count"
            className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#18253C] border border-slate-200 dark:border-slate-700 text-xs font-mono font-extrabold text-slate-700 dark:text-slate-200"
          >
            {photos.length}/{MAX_WORKER_PORTFOLIO_PHOTOS}
          </span>

          {editable && (
            <>
              <input
                ref={inputRef}
                data-testid="worker-portfolio-file-input"
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handleFilesSelected(e)}
              />
              <button
                type="button"
                data-testid="worker-portfolio-add-btn"
                disabled={uploading || remaining <= 0}
                onClick={() => inputRef.current?.click()}
                className={`h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                  remaining <= 0
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    : 'bg-teal-600 hover:bg-teal-500 text-white cursor-pointer'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                <span>{uploading ? 'Yüklənir...' : 'Şəkil əlavə et'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {photos.length === 0 ? (
        <div
          data-testid="worker-portfolio-empty"
          className="py-8 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D1626] text-center space-y-2"
        >
          <ImagePlus className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Hələ şəkil əlavə edilməyib. Gördüyünüz işlərin şəkillərini buraya əlavə edin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
          {photos.map((photo, idx) => (
            <div
              key={photo.id}
              data-testid={`worker-portfolio-item-${idx}`}
              className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0D1626]"
            >
              <button
                type="button"
                onClick={() => setPreviewPhoto(photo)}
                className="!min-w-0 !min-h-0 w-full h-full block cursor-pointer"
                aria-label={`Şəkil ${idx + 1}`}
              >
                <img
                  src={photo.dataUrl}
                  alt={`Usta iş şəkli ${idx + 1}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
              {editable && (
                <button
                  type="button"
                  data-testid={`worker-portfolio-delete-${idx}`}
                  onClick={() => handleRemove(photo.id)}
                  aria-label={`Şəkil ${idx + 1} sil`}
                  className="!min-w-7 !min-h-7 w-7 h-7 rounded-lg bg-slate-950/75 hover:bg-rose-600 text-white flex items-center justify-center absolute top-1.5 right-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {remaining <= 0 && editable && (
        <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
          Maksimum {MAX_WORKER_PORTFOLIO_PHOTOS} şəkil limitinə çatdınız. Yenisini əlavə etmək üçün köhnə şəkillərdən silin.
        </p>
      )}

      {previewPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl max-h-[88vh] rounded-2xl overflow-hidden border border-white/15 bg-slate-950"
          >
            <img
              src={previewPhoto.dataUrl}
              alt="Portfel şəkli"
              className="max-w-full max-h-[84vh] object-contain"
            />
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              aria-label="Bağla"
              className="w-9 h-9 rounded-full bg-slate-900/90 border border-white/20 text-white flex items-center justify-center absolute top-3 right-3 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
