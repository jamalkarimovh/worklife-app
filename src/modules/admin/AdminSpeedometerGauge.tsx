import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Clock,
  Gauge,
  Radio,
  TrendingUp,
  UserCheck,
  UserPlus,
  Zap,
} from 'lucide-react';
import { formatTransferRate, type LiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import { useViewportMode } from '../../hooks/useViewportMode.ts';
import {
  BigMatteSpeedometerSvg,
  LOAD_ZONES,
  MiniMatteSpeedometerSvg,
  SPEED_ZONES,
  type MetricDetailId,
} from './MatteSpeedometerPrimitives.tsx';

interface AdminSpeedometerGaugeProps {
  /** System speed / performance index in range 1.0 - 10.0 */
  score: number;
  activeUsersCount: number;
  newUsers24hCount: number;
  systemErrorsCount: number;
  missingReceiptsCount: number;
  latencyMs: number;
  financialOpsCount?: number;
  telemetry?: LiveTelemetrySnapshot;
  onOpenActiveUsers?: () => void;
  onOpenNewUsers24h?: () => void;
  onOpenSystemErrors?: () => void;
  onSelectMetric?: (metric: MetricDetailId) => void;
}

function getZoneStatus(score: number) {
  if (score >= 7.8) {
    return {
      shortLabel: 'Maksimum',
      badgeLabel: 'Maksimum Sürət',
      badgeStyle: 'bg-[#0E2A2F] border-[#10B981] text-emerald-300',
    };
  }
  if (score >= 5.5) {
    return {
      shortLabel: 'Yaxşı',
      badgeLabel: 'Yaxşı Sürət',
      badgeStyle: 'bg-[#10233D] border-[#38BDF8] text-sky-300',
    };
  }
  if (score >= 3.2) {
    return {
      shortLabel: 'Orta',
      badgeLabel: 'Orta Sürət',
      badgeStyle: 'bg-[#2A220B] border-[#FACC15] text-yellow-300',
    };
  }
  return {
    shortLabel: 'Minimum',
    badgeLabel: 'Minimum Sürət',
    badgeStyle: 'bg-[#2A121B] border-[#EF4444] text-rose-300',
  };
}

function formatDialTransfer(kbps: number): string {
  const safe = Math.max(0, Number.isFinite(kbps) ? kbps : 0);
  if (safe >= 1024) {
    return `${(safe / 1024).toFixed(1)} MB`;
  }
  return `${safe.toFixed(1)} KB`;
}

export function AdminSpeedometerGauge({
  score,
  activeUsersCount,
  newUsers24hCount,
  systemErrorsCount,
  missingReceiptsCount,
  latencyMs,
  financialOpsCount = 0,
  telemetry,
  onOpenActiveUsers,
  onOpenNewUsers24h,
  onOpenSystemErrors,
  onSelectMetric,
}: AdminSpeedometerGaugeProps) {
  const { isDesktopWeb } = useViewportMode();
  const clamped = Math.min(10, Math.max(1, Number(score.toFixed(1))));
  const zone = getZoneStatus(clamped);

  const livePingMs = telemetry?.pingMs ?? latencyMs;
  const liveApiMs = telemetry?.apiAvgMs ?? latencyMs;
  const liveUpKbps = telemetry?.upKbps ?? 1.4;
  const liveDownKbps = telemetry?.downKbps ?? 2.8;

  // Strictly left -> right increase as ms / value grows
  const apiLoadRatio = Math.min(0.98, Math.max(0.05, liveApiMs / 340));
  const pingLoadRatio = Math.min(0.98, Math.max(0.05, livePingMs / 220));
  const throughputScore = Math.max(
    18,
    Math.min(100, 98 - missingReceiptsCount * 10 - systemErrorsCount * 4 + Math.min(8, financialOpsCount))
  );
  const upRatio = Math.min(0.98, Math.max(0.06, liveUpKbps / 40));
  const downRatio = Math.min(0.98, Math.max(0.06, liveDownKbps / 65));

  return (
    <div
      data-testid="admin-speedometer-gauge"
      className="rounded-2xl bg-[#111B2E] border-2 border-[#38BDF8] p-2 sm:p-2.5 lg:p-4 space-y-2 lg:space-y-3 relative overflow-hidden"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 lg:gap-2 min-w-0">
          <span className="w-4 h-4 lg:w-6 lg:h-6 rounded lg:rounded-lg bg-[#1E293B] border border-[#FACC15] text-yellow-400 flex items-center justify-center shrink-0">
            <Zap className="w-2.5 h-2.5 lg:w-3.5 lg:h-3.5" />
          </span>
          <h3 className="font-display text-[9.5px] lg:text-sm font-black uppercase tracking-wider text-slate-100 truncate">
            Sistemin işləmə sürəti<span className="sr-only"> və yükü</span>
          </h3>
        </div>
        <span className={`px-2 py-0.5 lg:px-3 lg:py-1 rounded-full border text-[8.5px] lg:text-xs font-extrabold shrink-0 ${zone.badgeStyle}`}>
          {zone.badgeLabel}
        </span>
      </div>

      {/* Main Matte 1-10 Speedometer Left + 2 Stacked Mini Speedometers Right */}
      <div className="grid grid-cols-[1.28fr_1fr] lg:grid-cols-[1.55fr_1fr] gap-1.5 lg:gap-3 items-stretch">
        <button
          type="button"
          data-testid="admin-metric-speed"
          onClick={() => onSelectMetric?.('speed')}
          className="!min-w-0 w-full rounded-xl bg-[#0E1729] border border-[#334155] hover:border-[#10B981] px-1.5 py-1 lg:px-4 lg:py-3 flex flex-col items-center justify-between text-left transition-colors cursor-pointer overflow-hidden"
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="text-[7.8px] lg:text-sm font-bold text-slate-300 truncate">
              Ümumi Sürət İndeksi (1–10)
            </span>
            <span className="w-3.5 h-3.5 lg:w-6 lg:h-6 rounded lg:rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-400 flex items-center justify-center shrink-0">
              <Gauge className="w-2.5 h-2.5 lg:w-3.5 lg:h-3.5" />
            </span>
          </div>
          <BigMatteSpeedometerSvg
            ratio={(clamped - 1) / 9}
            valueText={`${clamped.toFixed(1)} / 10`}
            zoneText={zone.shortLabel}
            zones={SPEED_ZONES}
            wideSemicircle={isDesktopWeb}
            ariaLabel={`Sistemin işləmə sürəti və yükü ${clamped} / 10`}
          />
        </button>

        <div className="grid grid-rows-2 gap-1.5 lg:gap-3">
          {/* Sistem MS Speedometer */}
          <button
            type="button"
            data-testid="admin-mini-gauge-latency"
            onClick={() => onSelectMetric?.('latency')}
            className="!min-w-0 w-full rounded-xl bg-[#0E1729] border border-[#38BDF8] hover:border-sky-300 px-1.5 py-1 lg:px-3 lg:py-2 flex flex-col items-center justify-between text-left transition-colors cursor-pointer overflow-hidden"
          >
            <div className="w-full flex items-center justify-between gap-1">
              <span className="text-[8px] lg:text-xs font-bold text-slate-200 truncate">Sistem MS</span>
              <span className="w-3.5 h-3.5 lg:w-5 lg:h-5 rounded bg-[#10233D] border border-[#38BDF8] text-sky-400 flex items-center justify-center shrink-0">
                <Clock className="w-2.5 h-2.5 lg:w-3 lg:h-3" />
              </span>
            </div>
            <MiniMatteSpeedometerSvg
              ratio={apiLoadRatio}
              valueText={`${liveApiMs} ms`}
              zones={LOAD_ZONES}
              wideSemicircle={isDesktopWeb}
              ariaLabel={`Sistem MS ${liveApiMs} ms`}
            />
          </button>

          {/* Maliyyə Sürəti Speedometer */}
          <button
            type="button"
            data-testid="admin-mini-gauge-ops"
            onClick={() => onSelectMetric?.('ops')}
            className="!min-w-0 w-full rounded-xl bg-[#0E1729] border border-[#10B981] hover:border-emerald-300 px-1.5 py-1 lg:px-3 lg:py-2 flex flex-col items-center justify-between text-left transition-colors cursor-pointer overflow-hidden"
          >
            <div className="w-full flex items-center justify-between gap-1">
              <span className="text-[8px] lg:text-xs font-bold text-slate-200 truncate">Maliyyə Sürəti</span>
              <span className="w-3.5 h-3.5 lg:w-5 lg:h-5 rounded bg-[#0E2A2F] border border-[#10B981] text-emerald-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-2.5 h-2.5 lg:w-3 lg:h-3" />
              </span>
            </div>
            <MiniMatteSpeedometerSvg
              ratio={throughputScore / 100}
              valueText={`${throughputScore}%`}
              zones={SPEED_ZONES}
              wideSemicircle={isDesktopWeb}
              ariaLabel={`Maliyyə Sürəti ${throughputScore}%`}
            />
          </button>
        </div>
      </div>

      {/* 3 Colorful Matte Network Speedometers (Göndərmə · Qəbul · Ping) with Corner Icons */}
      <div className="grid grid-cols-3 gap-1.5 lg:gap-3">
        <button
          type="button"
          data-testid="admin-mini-gauge-up"
          onClick={() => onSelectMetric?.('up')}
          className="!min-w-0 w-full rounded-xl bg-[#0E1729] border border-[#10B981] hover:border-emerald-300 px-1.5 py-1 lg:px-3 lg:py-2 flex flex-col items-center justify-between transition-colors cursor-pointer overflow-hidden"
          title={`Məlumat Göndərmə: ${formatTransferRate(liveUpKbps)}`}
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="text-[7.8px] lg:text-xs font-bold text-emerald-200 truncate">
              Göndərmə<span className="sr-only"> Məlumat Göndərmə (Up)</span>
            </span>
            <span className="w-3.5 h-3.5 lg:w-5 lg:h-5 rounded bg-[#0E2A2F] border border-[#10B981] text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowUp className="w-2.5 h-2.5 lg:w-3 lg:h-3" />
            </span>
          </div>
          <MiniMatteSpeedometerSvg
            ratio={upRatio}
            valueText={formatDialTransfer(liveUpKbps)}
            zones={SPEED_ZONES}
            wideSemicircle={isDesktopWeb}
          />
        </button>

        <button
          type="button"
          data-testid="admin-mini-gauge-down"
          onClick={() => onSelectMetric?.('down')}
          className="!min-w-0 w-full rounded-xl bg-[#0E1729] border border-[#38BDF8] hover:border-sky-300 px-1.5 py-1 lg:px-3 lg:py-2 flex flex-col items-center justify-between transition-colors cursor-pointer overflow-hidden"
          title={`Məlumat Qəbulu: ${formatTransferRate(liveDownKbps)}`}
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="text-[7.8px] lg:text-xs font-bold text-sky-200 truncate">
              Qəbul<span className="sr-only"> Məlumat Qəbulu (Down)</span>
            </span>
            <span className="w-3.5 h-3.5 lg:w-5 lg:h-5 rounded bg-[#10233D] border border-[#38BDF8] text-sky-400 flex items-center justify-center shrink-0">
              <ArrowDown className="w-2.5 h-2.5 lg:w-3 lg:h-3" />
            </span>
          </div>
          <MiniMatteSpeedometerSvg
            ratio={downRatio}
            valueText={formatDialTransfer(liveDownKbps)}
            zones={SPEED_ZONES}
            wideSemicircle={isDesktopWeb}
          />
        </button>

        <button
          type="button"
          data-testid="admin-mini-gauge-ping"
          onClick={() => onSelectMetric?.('ping')}
          className="!min-w-0 w-full rounded-xl bg-[#0E1729] border border-[#FACC15] hover:border-yellow-300 px-1.5 py-1 lg:px-3 lg:py-2 flex flex-col items-center justify-between transition-colors cursor-pointer overflow-hidden"
          title={`Anlıq Gecikmə (Ping): ${livePingMs} ms`}
        >
          <div className="w-full flex items-center justify-between gap-1">
            <span className="text-[7.8px] lg:text-xs font-bold text-yellow-200 truncate">Ping</span>
            <span className="w-3.5 h-3.5 lg:w-5 lg:h-5 rounded bg-[#2A220B] border border-[#FACC15] text-yellow-400 flex items-center justify-center shrink-0">
              <Radio className="w-2.5 h-2.5 lg:w-3 lg:h-3" />
            </span>
          </div>
          <MiniMatteSpeedometerSvg
            ratio={pingLoadRatio}
            valueText={`${livePingMs} ms`}
            zones={LOAD_ZONES}
            wideSemicircle={isDesktopWeb}
          />
        </button>
      </div>

      {/* 3 Colorful Matte Bottom Pill Buttons — ZERO overlap & ZERO truncation */}
      <div className="grid grid-cols-3 gap-1 lg:gap-2.5 pt-0.5 lg:pt-1">
        <button
          type="button"
          data-testid="admin-stat-active-users"
          onClick={onOpenActiveUsers}
          className="bg-[#0E2A2F] border border-[#10B981] hover:border-emerald-300 !min-w-0 !min-h-7 h-7 lg:!min-h-10 lg:h-10 px-1 lg:px-3 py-0.5 rounded-lg lg:rounded-xl flex items-center justify-center gap-0.5 lg:gap-1.5 text-center transition-colors cursor-pointer"
        >
          <UserCheck className="w-2.5 h-2.5 lg:w-4 lg:h-4 text-emerald-400 shrink-0" />
          <span className="text-[7.2px] sm:text-[8.2px] lg:text-xs font-bold tracking-tight text-emerald-100 whitespace-nowrap">
            Aktiv İstifadəçilər:{' '}
            <strong className="font-mono text-white shrink-0">{activeUsersCount}</strong>
          </span>
        </button>

        <button
          type="button"
          data-testid="admin-stat-new-24h"
          onClick={onOpenNewUsers24h}
          className="bg-[#10233D] border border-[#38BDF8] hover:border-sky-300 !min-w-0 !min-h-7 h-7 lg:!min-h-10 lg:h-10 px-1 lg:px-3 py-0.5 rounded-lg lg:rounded-xl flex items-center justify-center gap-0.5 lg:gap-1.5 text-center transition-colors cursor-pointer"
        >
          <UserPlus className="w-2.5 h-2.5 lg:w-4 lg:h-4 text-sky-400 shrink-0" />
          <span className="text-[7.2px] sm:text-[8.2px] lg:text-xs font-bold tracking-tight text-sky-100 whitespace-nowrap">
            + 24 Saat Yeni:{' '}
            <strong className="font-mono text-white shrink-0">{newUsers24hCount}</strong>
          </span>
        </button>

        <button
          type="button"
          data-testid="admin-stat-system-errors"
          onClick={onOpenSystemErrors}
          className={`${
            systemErrorsCount > 0
              ? 'bg-[#2A121B] border border-[#EF4444] hover:border-rose-300'
              : 'bg-[#0E2A2F] border border-[#10B981] hover:border-emerald-300'
          } !min-w-0 !min-h-7 h-7 lg:!min-h-10 lg:h-10 px-1 lg:px-3 py-0.5 rounded-lg lg:rounded-xl flex items-center justify-center gap-0.5 lg:gap-1.5 text-center transition-colors cursor-pointer`}
        >
          <AlertTriangle
            className={`w-2.5 h-2.5 lg:w-4 lg:h-4 shrink-0 ${
              systemErrorsCount > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          />
          <span
            className={`text-[7.2px] sm:text-[8.2px] lg:text-xs font-bold tracking-tight whitespace-nowrap ${
              systemErrorsCount > 0 ? 'text-rose-100' : 'text-emerald-100'
            }`}
          >
            Sistem Xətaları:{' '}
            <strong className="font-mono text-white shrink-0">{systemErrorsCount}</strong>
          </span>
        </button>
      </div>
    </div>
  );
}
