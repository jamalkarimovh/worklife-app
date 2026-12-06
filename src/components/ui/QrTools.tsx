import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, QrCode, ScanLine } from 'lucide-react';
import { getOrCreateCourierQrSession } from '../../services/worklifeStore.ts';
import { ModalSheet } from '../../shared/components/ModalSheet.tsx';

/**
 * Deterministic crisp QR-matrix SVG for displaying the Courier's QR identity.
 */
export function QrCodeSvg({ value, size = 128 }: { value: string; size?: number }) {
  const grid = 21;
  const cells: boolean[] = [];
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inCorner = (rr: number, cc: number) => rr < 7 && cc < 7;
    if (inCorner(r, c) || inCorner(r, grid - 1 - c) || inCorner(grid - 1 - r, c)) {
      const lr = r >= grid - 7 ? r - (grid - 7) : r;
      const lc = c >= grid - 7 ? c - (grid - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    }
    return null;
  };

  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      const finder = isFinder(r, c);
      if (finder !== null) {
        cells.push(finder);
      } else {
        const seed = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
        cells.push((seed & 1) === 1);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className="rounded-xl bg-white p-2 border border-slate-200 shadow-xs"
      role="img"
      aria-label={`QR kod: ${value}`}
    >
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const r = Math.floor(idx / grid);
        const c = idx % grid;
        return <rect key={idx} x={c} y={r} width={1} height={1} fill="#0F172A" />;
      })}
    </svg>
  );
}

interface QrScannerModalProps {
  orderNumber: number;
  workerName: string;
  jobAddress?: string;
  courierNameOverride?: string;
  onClose: () => void;
  onScanned: (qrCode: string, courierName: string) => void;
}

export function QrScannerModal({
  orderNumber,
  workerName,
  jobAddress,
  courierNameOverride,
  onClose,
  onScanned,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onScannedRef = useRef(onScanned);

  useEffect(() => {
    onScannedRef.current = onScanned;
  }, [onScanned]);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [activeCourier] = useState(() => getOrCreateCourierQrSession());
  const effectiveCourierName = courierNameOverride || activeCourier.courierName;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const startCamera = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Bu cihazda kamera oxuyucusu əlçatan deyil — aşağıdan QR kodu skan edin.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraActive(true);
        }

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => {
              detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
            };
          }
        ).BarcodeDetector;

        if (DetectorCtor && videoRef.current) {
          const detector = new DetectorCtor({ formats: ['qr_code'] });
          const tick = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              const found = await detector.detect(videoRef.current);
              const val = found[0]?.rawValue?.trim();
              if (val) {
                onScannedRef.current(val, effectiveCourierName);
                return;
              }
            } catch {
              // Keep scanning
            }
            rafId = window.requestAnimationFrame(() => {
              void tick();
            });
          };
          rafId = window.requestAnimationFrame(() => {
            void tick();
          });
        }
      } catch {
        if (!cancelled) {
          setCameraError('Kamera icazəsi verilmədi. Aktiv kuryer QR kodunu aşağıdan skan edin.');
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }, [effectiveCourierName]);

  return (
    <ModalSheet
      title={`QR Kod Oxuyucu · Sifariş #${orderNumber}`}
      icon={<QrCode className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-400/70"
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-0.5">
          <p className="font-bold text-slate-800 dark:text-slate-100">Usta: {workerName}</p>
          {jobAddress && (
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Ünvan: {jobAddress}</p>
          )}
          <p className="text-[11px] text-sky-700 dark:text-sky-300 font-semibold">
            Təyin edilən kuryer: {effectiveCourierName}
          </p>
        </div>

        <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 h-44 flex items-center justify-center">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`w-full h-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="w-28 h-28 rounded-2xl border-2 border-amber-400/90 flex items-center justify-center bg-amber-400/5">
              <ScanLine className="w-8 h-8 text-amber-400 animate-pulse" />
            </div>
            {!cameraActive && (
              <p className="mt-2 px-3 text-center text-[11px] text-slate-300 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{cameraError ?? 'Kamera işə salınır...'}</span>
              </p>
            )}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-2">
          <p className="text-[11px] font-bold text-sky-900 dark:text-sky-200">
            Çatdırılma (Kuryer) Bölməsinin Aktiv QR Kodu:
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-700">
              {activeCourier.qrCode}
            </span>
            <button
              type="button"
              onClick={() => onScanned(activeCourier.qrCode, effectiveCourierName)}
              className="min-h-9 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>QR Kodu Skan Et</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onScanned((manualCode || activeCourier.qrCode).trim(), effectiveCourierName);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="QR kodu əl ilə yazın (məs: WL-KURYER-2026)"
            className="flex-1 min-h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono outline-none"
          />
          <button
            type="submit"
            className="min-h-10 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Təsdiqlə
          </button>
        </form>
      </div>
    </ModalSheet>
  );
}
