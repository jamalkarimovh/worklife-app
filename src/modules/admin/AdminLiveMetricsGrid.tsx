import { useState } from 'react';
import {
  Activity,
  ArrowUpDown,
  Cpu,
  Database,
  Layers,
  Link2,
  RefreshCw,
} from 'lucide-react';
import { formatTransferRate, type LiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import { useViewportMode } from '../../hooks/useViewportMode.ts';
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
import { AdminCornerHelp, type AdminCornerHelpKey } from './adminCornerHelp.tsx';

interface AdminLiveMetricsGridProps {
  telemetry: LiveTelemetrySnapshot;
  quantumMode?: boolean;
  onSelectMetric?: (metric: MetricDetailId) => void;
}

export function AdminLiveMetricsGrid({
  telemetry,
  quantumMode = false,
  onSelectMetric,
}: AdminLiveMetricsGridProps) {
  const { isDesktopWeb } = useViewportMode();
  const [gaugeModes, setGaugeModes] = useState<Record<string, GaugeDisplayMode>>(() =>
    loadGaugeDisplayModes()
  );

  const setMode = (id: string, mode: GaugeDisplayMode) => {
    setGaugeModes(saveGaugeDisplayMode(id, mode));
  };

  const cpuRatio = Math.min(0.98, Math.max(0.05, telemetry.cpuPercent / 100));
  const ramRatio = Math.min(0.98, Math.max(0.05, telemetry.ramPercent / 100));
  const dbRatio = Math.min(0.98, Math.max(0.08, telemetry.dbQueriesPerSec / 220));
  const wsRatio = Math.min(0.98, Math.max(0.08, (telemetry.wsActiveConnections + 8) / 220));
  const apiRatio = Math.min(0.98, Math.max(0.05, telemetry.apiAvgMs / 340));
  const netRatio = Math.min(0.98, Math.max(0.06, telemetry.totalNetKbps / 95));

  const cards = [
    {
      metricId: 'cpu' as MetricDetailId,
      helpKey: 'gauge_cpu' as AdminCornerHelpKey,
      testId: 'admin-metric-cpu',
      title: 'CPU Yükü',
      fullTitle: 'CPU Yüklənməsi',
      valueText: `${telemetry.cpuPercent}%`,
      ratio: cpuRatio,
      zones: LOAD_ZONES,
      borderHex: '#38BDF8',
      badgeBg: '#10233D',
      titleColor: 'text-sky-200',
      icon: <Cpu className="w-2.5 h-2.5 text-sky-400" />,
    },
    {
      metricId: 'ram' as MetricDetailId,
      helpKey: 'gauge_ram' as AdminCornerHelpKey,
      testId: 'admin-metric-ram',
      title: 'RAM Yaddaş',
      fullTitle: 'RAM İstifadəsi',
      valueText: `${telemetry.ramPercent}%`,
      ratio: ramRatio,
      zones: LOAD_ZONES,
      borderHex: '#10B981',
      badgeBg: '#0E2A2F',
      titleColor: 'text-emerald-200',
      icon: <Layers className="w-2.5 h-2.5 text-emerald-400" />,
    },
    {
      metricId: 'db' as MetricDetailId,
      helpKey: 'gauge_db' as AdminCornerHelpKey,
      testId: 'admin-metric-db',
      title: 'Baza (DB)',
      fullTitle: 'Verilənlər Bazası',
      valueText: `${telemetry.dbQueriesPerSec}/s`,
      ratio: dbRatio,
      zones: SPEED_ZONES,
      borderHex: '#A855F7',
      badgeBg: '#24143A',
      titleColor: 'text-purple-200',
      icon: <Database className="w-2.5 h-2.5 text-purple-400" />,
    },
    {
      metricId: 'ws' as MetricDetailId,
      helpKey: 'gauge_ws' as AdminCornerHelpKey,
      testId: 'admin-metric-ws',
      title: 'WebSocket',
      fullTitle: 'WebSocket',
      valueText: `${telemetry.wsActiveConnections} aktiv`,
      ratio: wsRatio,
      zones: SPEED_ZONES,
      borderHex: '#FACC15',
      badgeBg: '#2A220B',
      titleColor: 'text-yellow-200',
      icon: <Link2 className="w-2.5 h-2.5 text-yellow-400" />,
    },
    {
      metricId: 'api' as MetricDetailId,
      helpKey: 'gauge_api' as AdminCornerHelpKey,
      testId: 'admin-metric-api',
      title: 'API Cavab',
      fullTitle: 'API Cavab',
      valueText: `${telemetry.apiAvgMs} ms`,
      ratio: apiRatio,
      zones: LOAD_ZONES,
      borderHex: '#F97316',
      badgeBg: '#2C160A',
      titleColor: 'text-orange-200',
      icon: <Activity className="w-2.5 h-2.5 text-orange-400" />,
    },
    {
      metricId: 'network' as MetricDetailId,
      helpKey: 'gauge_network' as AdminCornerHelpKey,
      testId: 'admin-metric-network',
      title: 'Şəbəkə',
      fullTitle: 'Şəbəkə',
      valueText: formatTransferRate(telemetry.totalNetKbps).replace('/s', ''),
      ratio: netRatio,
      zones: SPEED_ZONES,
      borderHex: '#EF4444',
      badgeBg: '#2A121B',
      titleColor: 'text-rose-200',
      icon: <ArrowUpDown className="w-2.5 h-2.5 text-rose-400" />,
    },
  ];

  return (
    <div
      data-testid="admin-live-metrics-grid"
      data-quantum-active={quantumMode ? 'true' : 'false'}
      className={`relative rounded-2xl p-2.5 lg:p-3 space-y-2 overflow-hidden transition-all duration-500 ${
        quantumMode
          ? 'wl-quantum-hero-deck'
          : 'bg-[#111B2E] border border-[#293A57]'
      }`}
    >
      {quantumMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden"
        >
          <div className="wl-quantum-ambient-orb wl-quantum-ambient-orb-violet" />
          <div className="wl-quantum-scanline-sweep" />
        </div>
      )}
      <AdminCornerHelp k="live_metrics_section" className="top-1.5 left-1.5" />
      <div className="relative z-10 flex items-center justify-between gap-2 pl-4">
        <div className="flex items-center gap-1.5 min-w-0">
          <Activity
            className={`w-3.5 h-3.5 shrink-0 ${
              quantumMode ? 'text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]' : 'text-emerald-400'
            }`}
          />
          <h3 className="font-display text-[10px] lg:text-xs font-black uppercase tracking-wider text-white truncate">
            Canlı Metriklər (Real-Zamanlı)
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 text-[8.5px] font-bold text-slate-300 shrink-0">
          <RefreshCw
            className={`w-2.5 h-2.5 text-emerald-400 ${quantumMode ? 'animate-spin' : ''}`}
            style={quantumMode ? { animationDuration: '7s' } : undefined}
          />
          Spidometr · Şkala · Volume
        </span>
      </div>

      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {cards.map((card) => {
          const mode: GaugeDisplayMode = gaugeModes[card.metricId] ?? 'dial';
          return (
            <div
              key={card.testId}
              className={`relative min-w-0 rounded-xl border p-1.5 flex flex-col justify-between gap-1 overflow-hidden transition-all duration-300 ${
                quantumMode ? 'wl-quantum-gauge-pod' : 'bg-[#0E1729]'
              }`}
              style={{
                borderColor: card.borderHex,
                ...(quantumMode
                  ? {
                      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -3px 10px rgba(0,0,0,0.88), 0 10px 22px -6px rgba(0,0,0,0.92), 0 0 16px -4px ${card.borderHex}55`,
                    }
                  : {}),
              }}
            >
              {quantumMode && <span aria-hidden="true" className="wl-quantum-pod-glare" />}
              <AdminCornerHelp k={card.helpKey} className="top-1 left-1" />
              <button
                type="button"
                data-testid={card.testId}
                onClick={() => onSelectMetric?.(card.metricId)}
                className="!min-w-0 w-full flex-1 flex flex-col items-center justify-between gap-1 transition-transform active:scale-[0.98] cursor-pointer relative z-10"
                title={`${card.fullTitle}: ${card.valueText}`}
              >
                <div className="w-full flex items-center justify-between gap-1 pl-3.5">
                  <span className={`text-[8.5px] font-bold truncate ${card.titleColor}`}>
                    {card.title}
                    <span className="sr-only"> {card.fullTitle}</span>
                  </span>
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      quantumMode ? 'wl-quantum-icon-jewel' : ''
                    }`}
                    style={{ backgroundColor: card.badgeBg, borderColor: card.borderHex }}
                  >
                    {card.icon}
                  </span>
                </div>

                <AdaptiveTelemetryVisual
                  mode={mode}
                  variant="mini"
                  ratio={card.ratio}
                  valueText={card.valueText}
                  zones={card.zones}
                  wideSemicircle={isDesktopWeb}
                  quantumMode={quantumMode}
                  ariaLabel={`${card.fullTitle} ${card.valueText}`}
                />
              </button>
              <div className="relative z-10">
                <GaugeModeSwitcherStrip
                  gaugeId={card.metricId}
                  activeMode={mode}
                  quantumMode={quantumMode}
                  onChange={(nextMode) => setMode(card.metricId, nextMode)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
