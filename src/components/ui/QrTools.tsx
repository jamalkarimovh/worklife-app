import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CheckCircle2, QrCode, ScanLine } from 'lucide-react';
import { getOrCreateCourierQrSession } from '../../services/worklifeStore.ts';
import { ModalSheet } from '../../shared/components/ModalSheet.tsx';
import { encodeQrMatrix } from './qrEncoder.ts';

/**
 * Standard ISO/IEC 18004 scannable QR-matrix SVG for displaying the Courier's QR identity.
 */
export function QrCodeSvg({ value, size = 128 }: { value: string; size?: number }) {
  const { modules, size: grid } = useMemo(() => encodeQrMatrix(value), [value]);
  const quiet = 2;
  const total = grid + quiet * 2;

  return (
    <svg
      data-testid="qr-code-svg"
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="rounded-xl bg-white p-1.5 border border-slate-200 shadow-xs"
      role="img"
      aria-label={`QR kod: ${value}`}
    >
      <rect x={0} y={0} width={total} height={total} fill="#FFFFFF" />
      {modules.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#0F172A"
            />
          ) : null
        )
      )}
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
  const completedRef = useRef(false);
  const autoScanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onScannedRef.current = onScanned;
  }, [onScanned]);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanState, setScanState] = useState<'searching' | 'detected'>('searching');
  const [detectedCode, setDetectedCode] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [activeCourier] = useState(() => getOrCreateCourierQrSession());
  const effectiveCourierName = courierNameOverride || activeCourier.courierName;

  // Item #28: Turn yellow frame green and automatically complete QR scan when code aligns in frame
  const triggerAutoDetectedScan = useCallback(
    (rawCode: string, immediate = false) => {
      const cleaned = rawCode.trim();
      if (!cleaned || completedRef.current) return;
      completedRef.current = true;
      setDetectedCode(cleaned);
      setScanState('detected');

      if (immediate) {
        onScannedRef.current(cleaned, effectiveCourierName);
        return;
      }

      if (autoScanTimerRef.current) window.clearTimeout(autoScanTimerRef.current);
      autoScanTimerRef.current = window.setTimeout(() => {
        onScannedRef.current(cleaned, effectiveCourierName);
      }, 280);
    },
    [effectiveCourierName]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = (code: string) => {
      if (code && code.trim()) {
        triggerAutoDetectedScan(code);
      }
    };
    window.__worklifeOnQrScanned = handler;
    return () => {
      if (window.__worklifeOnQrScanned === handler) {
        delete window.__worklifeOnQrScanned;
      }
    };
  }, [triggerAutoDetectedScan]);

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
            if (cancelled || completedRef.current || !videoRef.current) return;
            try {
              const found = await detector.detect(videoRef.current);
              const val = found[0]?.rawValue?.trim();
              if (val) {
                triggerAutoDetectedScan(val);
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
      if (autoScanTimerRef.current) window.clearTimeout(autoScanTimerRef.current);
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }, [triggerAutoDetectedScan]);

  const isDetected = scanState === 'detected';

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

        {/* Item #28: Auto QR Scanner Frame — Yellow while searching, Green when aligned/detected -> Auto-scan */}
        <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 h-48 flex items-center justify-center">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`w-full h-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-3">
            <div
              data-testid={isDetected ? 'qr-scanner-frame-ready' : 'qr-scanner-frame'}
              data-scan-state={scanState}
              className={`w-32 h-32 rounded-2xl border-[3px] flex items-center justify-center transition-colors duration-200 ${
                isDetected
                  ? 'border-emerald-400 bg-emerald-400/20 shadow-[0_0_24px_rgba(16,185,129,0.5)]'
                  : 'border-amber-400 bg-amber-400/5'
              }`}
            >
              {isDetected ? (
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              ) : (
                <ScanLine className="w-8 h-8 text-amber-400 animate-pulse" />
              )}
            </div>
            <p
              data-testid="qr-scanner-status-label"
              className={`mt-2 px-3 py-1 rounded-full text-center text-[11px] font-bold flex items-center gap-1 ${
                isDetected
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900/80 text-amber-200'
              }`}
            >
              {isDetected ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    QR uyğunlaşdı ({detectedCode}) — avtomatik skan olunur...
                  </span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>
                    {cameraActive
                      ? 'QR kodu sarı çərçivəyə salın (yaşıl olduqda avtomatik skan olunacaq)'
                      : cameraError ?? 'Kamera işə salınır...'}
                  </span>
                </>
              )}
            </p>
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
              data-testid="qr-quick-auto-scan-btn"
              onClick={() => triggerAutoDetectedScan(activeCourier.qrCode, true)}
              className="min-h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>QR Kodu Skan Et</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            triggerAutoDetectedScan((manualCode || activeCourier.qrCode).trim(), true);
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
