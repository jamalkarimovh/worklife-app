import { useState } from 'react';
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
import { AdminCornerHelp, type AdminCornerHelpKey } from './adminCornerHelp.tsx';
import {
  AdaptiveTelemetryVisual,
  GaugeModeSwitcherStrip,
  LOAD_ZONES,
  loadGaugeDisplayModes,
  saveGaugeDisplayMode,
  SPEED_ZONES,
  type GaugeDisplayMode,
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
  quantumMode?: boolean;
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
  quantumMode = false,
  onOpenActiveUsers,
  onOpenNewUsers24h,
  onOpenSystemErrors,
  onSelectMetric,
}: AdminSpeedometerGaugeProps) {
  const { isDesktopWeb } = useViewportMode();
  const [gaugeModes, setGaugeModes] = useState<Record<string, GaugeDisplayMode>>(() =>
    loadGaugeDisplayModes()
  );

  const setMode = (id: string, mode: GaugeDisplayMode) => {
    setGaugeModes(saveGaugeDisplayMode(id, mode));
  };

  const clamped = Math.min(10, Math.max(1, Number(score.toFixed(1))));
  const zone = getZoneStatus(clamped);

  const livePingMs = telemetry?.pingMs ?? latencyMs;
  const liveApiMs = telemetry?.apiAvgMs ?? latencyMs;
  const liveUpKbps = telemetry?.upKbps ?? 1.4;
  const liveDownKbps = telemetry?.downKbps ?? 2.8;

  const apiLoadRatio = Math.min(0.98, Math.max(0.05, liveApiMs / 340));
  const pingLoadRatio = Math.min(0.98, Math.max(0.05, livePingMs / 220));
  const throughputScore = Math.max(
    18,
    Math.min(100, 98 - missingReceiptsCount * 10 - systemErrorsCount * 4 + Math.min(8, financialOpsCount))
  );
  const upRatio = Math.min(0.98, Math.max(0.06, liveUpKbps / 40));
  const downRatio = Math.min(0.98, Math.max(0.06, liveDownKbps / 65));

  const cards = [
    {
      id: 'speed' as MetricDetailId,
      helpKey: 'gauge_speed' as AdminCornerHelpKey,
      testId: 'admin-metric-speed',
      title: 'Ümumi Sürət (1–10)',
      srSuffix: '',
      borderClass: 'border-[#334155] hover:border-[#10B981]',
      badgeClass: 'bg-[#0E2A2F] border-[#10B981] text-emerald-400',
      labelClass: 'text-slate-200',
      icon: <Gauge className="w-2.5 h-2.5" />,
      variant: 'big' as const,
      ratio: (clamped - 1) / 9,
      valueText: `${clamped.toFixed(1)} / 10`,
      zoneText: zone.shortLabel,
      zones: SPEED_ZONES,
      titleAttr: `Sistemin işləmə sürəti və yükü: ${clamped} / 10`,
    },
    {
      id: 'latency' as MetricDetailId,
      helpKey: 'gauge_latency' as AdminCornerHelpKey,
      testId: 'admin-mini-gauge-latency',
      title: 'Sistem MS',
      srSuffix: '',
      borderClass: 'border-[#38BDF8] hover:border-sky-300',
      badgeClass: 'bg-[#10233D] border-[#38BDF8] text-sky-400',
      labelClass: 'text-slate-200',
      icon: <Clock className="w-2.5 h-2.5" />,
      variant: 'mini' as const,
      ratio: apiLoadRatio,
      valueText: `${liveApiMs} ms`,
      zones: LOAD_ZONES,
      titleAttr: `Sistem MS: ${liveApiMs} ms`,
    },
    {
      id: 'ops' as MetricDetailId,
      helpKey: 'gauge_ops' as AdminCornerHelpKey,
      testId: 'admin-mini-gauge-ops',
      title: 'Maliyyə Sürəti',
      srSuffix: '',
      borderClass: 'border-[#10B981] hover:border-emerald-300',
      badgeClass: 'bg-[#0E2A2F] border-[#10B981] text-emerald-400',
      labelClass: 'text-slate-200',
      icon: <TrendingUp className="w-2.5 h-2.5" />,
      variant: 'mini' as const,
      ratio: throughputScore / 100,
      valueText: `${throughputScore}%`,
      zones: SPEED_ZONES,
      titleAttr: `Maliyyə Sürəti: ${throughputScore}%`,
    },
    {
      id: 'up' as MetricDetailId,
      helpKey: 'gauge_up' as AdminCornerHelpKey,
      testId: 'admin-mini-gauge-up',
      title: 'Göndərmə',
      srSuffix: ' Məlumat Göndərmə (Up)',
      borderClass: 'border-[#10B981] hover:border-emerald-300',
      badgeClass: 'bg-[#0E2A2F] border-[#10B981] text-emerald-400',
      labelClass: 'text-emerald-200',
      icon: <ArrowUp className="w-2.5 h-2.5" />,
      variant: 'mini' as const,
      ratio: upRatio,
      valueText: formatDialTransfer(liveUpKbps),
      zones: SPEED_ZONES,
      titleAttr: `Məlumat Göndərmə: ${formatTransferRate(liveUpKbps)}`,
    },
    {
      id: 'down' as MetricDetailId,
      helpKey: 'gauge_down' as AdminCornerHelpKey,
      testId: 'admin-mini-gauge-down',
      title: 'Qəbul',
      srSuffix: ' Məlumat Qəbulu (Down)',
      borderClass: 'border-[#38BDF8] hover:border-sky-300',
      badgeClass: 'bg-[#10233D] border-[#38BDF8] text-sky-400',
      labelClass: 'text-sky-200',
      icon: <ArrowDown className="w-2.5 h-2.5" />,
      variant: 'mini' as const,
      ratio: downRatio,
      valueText: formatDialTransfer(liveDownKbps),
      zones: SPEED_ZONES,
      titleAttr: `Məlumat Qəbulu: ${formatTransferRate(liveDownKbps)}`,
    },
    {
      id: 'ping' as MetricDetailId,
      helpKey: 'gauge_ping' as AdminCornerHelpKey,
      testId: 'admin-mini-gauge-ping',
      title: 'Ping',
      srSuffix: '',
      borderClass: 'border-[#FACC15] hover:border-yellow-300',
      badgeClass: 'bg-[#2A220B] border-[#FACC15] text-yellow-400',
      labelClass: 'text-yellow-200',
      icon: <Radio className="w-2.5 h-2.5" />,
      variant: 'mini' as const,
      ratio: pingLoadRatio,
      valueText: `${livePingMs} ms`,
      zones: LOAD_ZONES,
      titleAttr: `Anlıq Gecikmə (Ping): ${livePingMs} ms`,
    },
  ];

  return (
    <div
      data-testid="admin-speedometer-gauge"
      data-quantum-active={quantumMode ? 'true' : 'false'}
      className={`rounded-2xl p-2.5 lg:p-3 space-y-2 relative overflow-hidden transition-all duration-500 ${
        quantumMode
          ? 'wl-quantum-hero-deck'
          : 'bg-[#111B2E] border-2 border-[#38BDF8]'
      }`}
    >
      {quantumMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden"
        >
          <div className="wl-quantum-ambient-orb wl-quantum-ambient-orb-cyan" />
          <div className="wl-quantum-ambient-orb wl-quantum-ambient-orb-emerald" />
          <div className="wl-quantum-scanline-sweep" />
        </div>
      )}
      <AdminCornerHelp k="speedometer_section" className="top-1.5 left-1.5" />
      {/* Header Row */}
      <div className="relative z-10 flex items-center justify-between gap-2 pl-4">
        <div className="flex items-center gap-1.5 lg:gap-2 min-w-0">
          <span
            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
              quantumMode
                ? 'wl-quantum-crest-badge text-cyan-200'
                : 'bg-[#1E293B] border border-[#FACC15] text-yellow-400'
            }`}
          >
            <Zap className="w-3 h-3" />
          </span>
          <h3 className="font-display text-[10px] lg:text-xs font-black uppercase tracking-wider text-slate-100 truncate">
            Sistemin işləmə sürəti<span className="sr-only"> və yükü</span>
          </h3>
          {quantumMode && (
            <span
              data-testid="quantum-cockpit-live-tag"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-black tracking-widest uppercase wl-quantum-holo-chip text-cyan-200 shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-ping" />
              QUANTUM 3D
            </span>
          )}
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full border text-[9px] lg:text-[10.5px] font-extrabold shrink-0 ${
            quantumMode ? `wl-quantum-zone-badge ${zone.badgeStyle}` : zone.badgeStyle
          }`}
        >
          {zone.badgeLabel}
        </span>
      </div>

      {/* Unified 6-column Telemetry Strip (card-width gauges + 3 mode switchers underneath) */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {cards.map((card) => {
          const mode: GaugeDisplayMode = gaugeModes[card.id] ?? 'dial';
          return (
            <div
              key={card.id}
              className={`relative min-w-0 rounded-xl border p-1.5 flex flex-col justify-between gap-1 transition-all duration-300 overflow-hidden ${
                quantumMode
                  ? `wl-quantum-gauge-pod ${card.borderClass}`
                  : `bg-[#0E1729] ${card.borderClass}`
              }`}
            >
              {quantumMode && <span aria-hidden="true" className="wl-quantum-pod-glare" />}
              <AdminCornerHelp k={card.helpKey} className="top-1 left-1" />
              <button
                type="button"
                data-testid={card.testId}
                onClick={() => onSelectMetric?.(card.id)}
                title={card.titleAttr}
                className="!min-w-0 w-full flex-1 flex flex-col items-center justify-between gap-1 text-center cursor-pointer relative z-10"
              >
                <div className="w-full flex items-center justify-between gap-1 pl-3.5">
                  <span className={`text-[8.5px] font-bold truncate ${card.labelClass}`}>
                    {card.title}
                    {card.srSuffix && <span className="sr-only">{card.srSuffix}</span>}
                  </span>
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      quantumMode ? `wl-quantum-icon-jewel ${card.badgeClass}` : card.badgeClass
                    }`}
                  >
                    {card.icon}
                  </span>
                </div>
                <AdaptiveTelemetryVisual
                  mode={mode}
                  variant={card.variant}
                  ratio={card.ratio}
                  valueText={card.valueText}
                  zoneText={card.zoneText}
                  zones={card.zones}
                  wideSemicircle={isDesktopWeb}
                  quantumMode={quantumMode}
                  ariaLabel={card.titleAttr}
                />
              </button>
              <div className="relative z-10">
                <GaugeModeSwitcherStrip
                  gaugeId={card.id}
                  activeMode={mode}
                  quantumMode={quantumMode}
                  onChange={(nextMode) => setMode(card.id, nextMode)}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3 Colorful Matte / Quantum 3D Bottom Pill Buttons */}
      <div className="relative z-10 grid grid-cols-3 gap-1.5 pt-0.5">
        <div className="relative">
          <AdminCornerHelp k="stat_active_users" className="top-1 left-1" />
          <button
            type="button"
            data-testid="admin-stat-active-users"
            onClick={onOpenActiveUsers}
            className={`w-full bg-[#0E2A2F] border border-[#10B981] hover:border-emerald-300 !min-w-0 !min-h-7 h-7 lg:!min-h-8 lg:h-8 pl-4 pr-1.5 lg:pr-3 rounded-lg flex items-center justify-center gap-1 text-center transition-all cursor-pointer ${
              quantumMode ? 'wl-quantum-stat-pill wl-quantum-stat-emerald' : ''
            }`}
          >
            <UserCheck className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-emerald-400 shrink-0" />
            <span className="text-[8px] lg:text-[11px] font-bold tracking-tight text-emerald-100 whitespace-nowrap">
              Aktiv İstifadəçilər:{' '}
              <strong className="font-mono text-white shrink-0">{activeUsersCount}</strong>
            </span>
          </button>
        </div>

        <div className="relative">
          <AdminCornerHelp k="stat_new_24h" className="top-1 left-1" />
          <button
            type="button"
            data-testid="admin-stat-new-24h"
            onClick={onOpenNewUsers24h}
            className={`w-full bg-[#10233D] border border-[#38BDF8] hover:border-sky-300 !min-w-0 !min-h-7 h-7 lg:!min-h-8 lg:h-8 pl-4 pr-1.5 lg:pr-3 rounded-lg flex items-center justify-center gap-1 text-center transition-all cursor-pointer ${
              quantumMode ? 'wl-quantum-stat-pill wl-quantum-stat-sky' : ''
            }`}
          >
            <UserPlus className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-sky-400 shrink-0" />
            <span className="text-[8px] lg:text-[11px] font-bold tracking-tight text-sky-100 whitespace-nowrap">
              + 24 Saat Yeni:{' '}
              <strong className="font-mono text-white shrink-0">{newUsers24hCount}</strong>
            </span>
          </button>
        </div>

        <div className="relative">
          <AdminCornerHelp k="stat_system_errors" className="top-1 left-1" />
          <button
            type="button"
            data-testid="admin-stat-system-errors"
            onClick={onOpenSystemErrors}
            className={`w-full ${
              systemErrorsCount > 0
                ? `bg-[#2A121B] border border-[#EF4444] hover:border-rose-300 ${
                    quantumMode ? 'wl-quantum-stat-pill wl-quantum-stat-rose' : ''
                  }`
                : `bg-[#0E2A2F] border border-[#10B981] hover:border-emerald-300 ${
                    quantumMode ? 'wl-quantum-stat-pill wl-quantum-stat-emerald' : ''
                  }`
            } !min-w-0 !min-h-7 h-7 lg:!min-h-8 lg:h-8 pl-4 pr-1.5 lg:pr-3 rounded-lg flex items-center justify-center gap-1 text-center transition-all cursor-pointer`}
          >
            <AlertTriangle
              className={`w-3 h-3 lg:w-3.5 lg:h-3.5 shrink-0 ${
                systemErrorsCount > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            />
            <span
              className={`text-[8px] lg:text-[11px] font-bold tracking-tight whitespace-nowrap ${
                systemErrorsCount > 0 ? 'text-rose-100' : 'text-emerald-100'
              }`}
            >
              Sistem Xətaları:{' '}
              <strong className="font-mono text-white shrink-0">{systemErrorsCount}</strong>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
