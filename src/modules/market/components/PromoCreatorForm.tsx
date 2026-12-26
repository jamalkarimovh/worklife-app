import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, ImagePlus, Megaphone, X } from 'lucide-react';
import { isSafeImageUrl } from '../../../core/security.ts';
import { processUploadedImage } from '../../../shared/utils/imageUpload.ts';

const BADGE_PRESETS = ['-15% Endirim', 'Pulsuz Çatdırılma', 'Təcili Stok', 'Topdan Qiymət'];

interface PromoCreatorFormProps {
  storeName: string;
  onCreate: (payload: {
    title: string;
    badgeText: string;
    description: string;
    photoDataUrl?: string;
  }) => void;
  onCancel: () => void;
}

export function PromoCreatorForm({ storeName, onCreate, onCancel }: PromoCreatorFormProps) {
  const [title, setTitle] = useState('');
  const [badge, setBadge] = useState(BADGE_PRESETS[0]);
  const [desc, setDesc] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await processUploadedImage(file, { maxDimension: 960, quality: 0.78 });
    if (!res.ok || !res.dataUrl) {
      setError(res.error || 'Şəkil yüklənə bilmədi.');
      return;
    }
    setError(null);
    setPhotoDataUrl(res.dataUrl);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Zəhmət olmasa reklam başlığını yazın.');
      return;
    }
    setError(null);
    onCreate({
      title: title.trim(),
      badgeText: badge,
      description: desc.trim(),
      photoDataUrl: photoDataUrl || undefined,
    });
    setTitle('');
    setDesc('');
    setPhotoDataUrl(null);
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="promo-creator-form"
      className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-300 dark:border-amber-800 space-y-2.5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Megaphone className="w-3.5 h-3.5 text-amber-500" />
          <span>Yeni Reklam Elanı · {storeName}</span>
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
        >
          Ləğv et
        </button>
      </div>

      <input
        type="text"
        maxLength={90}
        data-testid="promo-title-input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Məs: Bütün LED işıqlara -20% endirim"
        className="w-full min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
      />

      <div className="flex flex-wrap gap-1.5">
        {BADGE_PRESETS.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setBadge(b)}
            className={`min-h-8 px-2.5 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
              badge === b
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {b}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <textarea
          rows={4}
          maxLength={800}
          data-testid="promo-description-input"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Mal haqqında geniş məlumat yazın: marka, ölçü, keyfiyyət, qiymət üstünlüyü, stok və çatdırılma şərtləri..."
          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500 resize-y"
        />
        <p className="text-[10px] font-semibold text-right text-slate-400">{desc.length}/800</p>
      </div>

      <div className="space-y-2">
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          data-testid="promo-camera-input"
          className="hidden"
          onChange={(e) => void handlePhotoChange(e)}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          data-testid="promo-gallery-input"
          className="hidden"
          onChange={(e) => void handlePhotoChange(e)}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="promo-camera-btn"
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-9 px-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Kamera ilə çək</span>
          </button>
          <button
            type="button"
            data-testid="promo-gallery-btn"
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Qalereya</span>
          </button>
        </div>

        {photoDataUrl && isSafeImageUrl(photoDataUrl) && (
          <div
            data-testid="promo-photo-preview"
            className="relative rounded-xl overflow-hidden border border-amber-300 dark:border-amber-700 bg-slate-100 dark:bg-slate-900"
          >
            <img
              src={photoDataUrl}
              alt="Reklam şəkli önizləməsi"
              className="w-full h-36 object-cover"
            />
            <button
              type="button"
              data-testid="promo-photo-remove-btn"
              aria-label="Şəkli sil"
              onClick={() => setPhotoDataUrl(null)}
              className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-slate-950/80 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        data-testid="promo-submit-btn"
        className="w-full min-h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"
      >
        Reklamı Xəritə və Vitrində Paylaş
      </button>
    </form>
  );
}
