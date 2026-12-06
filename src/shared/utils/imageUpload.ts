export interface ImageUploadOptions {
  maxBytes?: number;
  maxDimension?: number;
  quality?: number;
}

export interface ProcessedImageResult {
  ok: boolean;
  dataUrl?: string;
  error?: string;
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('INVALID_READER_RESULT'));
      }
    };
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

function downscaleImageDataUrl(
  dataUrl: string,
  maxDimension: number,
  quality: number
): Promise<string> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.startsWith('data:image/') ? compressed : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Validates raster MIME type and file size, then resizes/compresses to prevent localStorage quota crashes.
 */
export async function processUploadedImage(
  file: File,
  options: ImageUploadOptions = {}
): Promise<ProcessedImageResult> {
  const maxBytes = options.maxBytes ?? 6 * 1024 * 1024;
  const maxDimension = options.maxDimension ?? 900;
  const quality = options.quality ?? 0.78;

  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      ok: false,
      error: 'Yalnız JPEG, PNG və ya WebP formatında şəkil yükləmək mümkündür.',
    };
  }
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `Şəkil ölçüsü maksimum ${Math.round(maxBytes / (1024 * 1024))} MB ola bilər.`,
    };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const compressed = await downscaleImageDataUrl(rawDataUrl, maxDimension, quality);
    return { ok: true, dataUrl: compressed };
  } catch {
    return {
      ok: false,
      error: 'Şəkil oxunarkən xəta baş verdi. Başqa fayl seçin.',
    };
  }
}
