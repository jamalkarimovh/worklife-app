import {
  Activity,
  AlertTriangle,
  Database,
  Gauge,
  GitBranch,
  Radio,
  RefreshCw,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import type {
  ConnectedDeviceInfo,
  LiveTelemetrySnapshot,
} from '../../services/liveTelemetry.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';
import {
  buildTopologyNodeDiagnostic,
  type ErrorDiagnosticItem,
  type ErrorDiagnosticReport,
  type LinkHealthState,
  type TopologyNodeId,
} from './AdminErrorDiagnosticsModal.tsx';

interface AdminLiveTopologyCardProps {
  telemetry: LiveTelemetrySnapshot;
  registeredUsersCount: number;
  onlineUsersCount: number;
  unresolvedErrorsCount?: number;
  missingReceiptsCount?: number;
  onlinePlatformSplit?: { ios: number; android: number; web: number };
  errorItems?: ErrorDiagnosticItem[];
  onOpenErrors?: () => void;
  onInspectError?: (report: ErrorDiagnosticReport) => void;
  onShowDeviceOnMap?: (device: ConnectedDeviceInfo) => void;
  onFindInAudit?: (code: string) => void;
  onAutoFixAll?: () => void;
  onTriggerSync?: () => void;
  refreshCadenceLabel?: string;
}

const STATE_COLOR: Record<LinkHealthState, string> = {
  healthy: '#34D399',
  degraded: '#FBBF24',
  error: '#EF4444',
  disconnected: '#94A3B8',
};

const STATE_BG: Record<LinkHealthState, string> = {
  healthy: '#0B2420',
  degraded: '#29200C',
  error: '#2A1219',
  disconnected: '#181E2B',
};

const STATE_LABEL: Record<LinkHealthState, string> = {
  healthy: 'Normal',
  degraded: 'Yükdə',
  error: 'Xəta',
  disconnected: 'Əlaqə yoxdur',
};

export function AdminLiveTopologyCard({
  telemetry,
  registeredUsersCount,
  onlineUsersCount,
  unresolvedErrorsCount = 0,
  missingReceiptsCount = 0,
  onlinePlatformSplit,
  errorItems = [],
  onOpenErrors,
  onInspectError,
  onShowDeviceOnMap,
  onFindInAudit,
  onAutoFixAll,
  onTriggerSync,
  refreshCadenceLabel = '0.2s Canlı',
}: AdminLiveTopologyCardProps) {
  const isBrowserOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const totalIssues = unresolvedErrorsCount + missingReceiptsCount;

  // Real-time platform presence (zero fake percentage split)
  const appleOnline = onlinePlatformSplit ? onlinePlatformSplit.ios : telemetry.onlinePlatforms.apple;
  const androidOnline = onlinePlatformSplit
    ? onlinePlatformSplit.android
    : telemetry.onlinePlatforms.android;
  const pcWebOnline = onlinePlatformSplit
    ? onlinePlatformSplit.web
    : telemetry.onlinePlatforms.pcWeb;
  const totalOnlineDevices = pcWebOnline + androidOnline + appleOnline;

  // Real-time node & inter-node link health evaluation
  const clientBaseState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : telemetry.pingMs > 220
      ? 'degraded'
      : 'healthy';
  const appleNodeState: LinkHealthState = !isBrowserOnline || appleOnline === 0 ? 'disconnected' : clientBaseState;
  const androidNodeState: LinkHealthState = !isBrowserOnline || androidOnline === 0 ? 'disconnected' : clientBaseState;
  const pcWebNodeState: LinkHealthState = !isBrowserOnline || pcWebOnline === 0 ? 'disconnected' : clientBaseState;

  const gatewayState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : unresolvedErrorsCount >= 3
      ? 'error'
      : telemetry.apiAvgMs > 200 || telemetry.pingMs > 160
        ? 'degraded'
        : 'healthy';
  const serverState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : telemetry.cpuPercent >= 90 || telemetry.ramPercent >= 92
      ? 'error'
      : telemetry.cpuPercent >= 70 || telemetry.ramPercent >= 78
        ? 'degraded'
        : 'healthy';
  const dbState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : telemetry.dbHealthPercent < 80
      ? 'error'
      : telemetry.dbLatencyMs > 90 || telemetry.dbHealthPercent < 96
        ? 'degraded'
        : 'healthy';
  const cacheState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : telemetry.cacheHitRatePercent < 30
      ? 'degraded'
      : 'healthy';
  const wsState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : !telemetry.sseConnected && totalOnlineDevices === 0
      ? 'disconnected'
      : telemetry.pingMs > 180
        ? 'degraded'
        : 'healthy';
  const workersState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : missingReceiptsCount > 0
      ? 'degraded'
      : 'healthy';
  const externalApiState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : unresolvedErrorsCount > 0
      ? 'error'
      : telemetry.apiAvgMs > 220
        ? 'degraded'
        : 'healthy';

  const coreStates: LinkHealthState[] = [
    pcWebNodeState,
    gatewayState,
    serverState,
    dbState,
    cacheState,
    wsState,
    workersState,
    externalApiState,
  ];
  const overallState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : coreStates.includes('error')
      ? 'error'
      : coreStates.includes('degraded')
        ? 'degraded'
        : 'healthy';

  const overallBadgeText =
    overallState === 'disconnected'
      ? '● OFLAYN'
      : overallState === 'error'
        ? '● XƏTA'
        : overallState === 'degraded'
          ? '● YÜKDƏ'
          : '● CANLI';
  const overallBadgeClass =
    overallState === 'disconnected'
      ? 'bg-slate-800 border-slate-500 text-slate-300'
      : overallState === 'error'
        ? 'bg-rose-950/80 border-rose-500 text-rose-300'
        : overallState === 'degraded'
          ? 'bg-amber-950/80 border-amber-500 text-amber-300'
          : 'bg-emerald-950/80 border-emerald-400/70 text-emerald-300';

  const errorRatePct =
    telemetry.reqPerSec > 0
      ? Math.min(99, Number(((totalIssues / Math.max(10, telemetry.reqPerSec * 10)) * 100).toFixed(2)))
      : totalIssues > 0
        ? 100
        : 0;
  const slaPct = Number(Math.max(90, 99.98 - errorRatePct * 0.4).toFixed(2));
  const loadRatio = Number(((telemetry.cpuPercent + telemetry.ramPercent) / 200).toFixed(2));

  const linkStrokeProps = (state: LinkHealthState) => ({
    stroke: STATE_COLOR[state],
    strokeWidth: state === 'error' ? 2.4 : 1.7,
    strokeDasharray: state === 'disconnected' ? '5 4' : state === 'error' ? '6 2' : undefined,
    opacity: state === 'disconnected' ? 0.55 : 0.94,
  });

  const issueCount = [
    gatewayState,
    serverState,
    dbState,
    cacheState,
    wsState,
    workersState,
    externalApiState,
  ].filter((s) => s === 'error' || s === 'disconnected' || s === 'degraded').length;

  const openNodeDiagnostic = (nodeId: TopologyNodeId, state: LinkHealthState) => {
    const effectiveTelemetry: LiveTelemetrySnapshot = {
      ...telemetry,
      onlinePlatforms: {
        pcWeb: pcWebOnline,
        android: androidOnline,
        apple: appleOnline,
        totalDevices: totalOnlineDevices,
        localPlatform: telemetry.onlinePlatforms.localPlatform,
      },
    };
    const actions = [];
    if (onOpenErrors && (totalIssues > 0 || nodeId === 'error_rate' || nodeId === 'workers' || nodeId === 'external_api' || nodeId === 'gateway')) {
      actions.push({
        label: 'Sistem Xətalarını Aç',
        tone: 'amber' as const,
        onClick: onOpenErrors,
      });
    }
    if (onTriggerSync) {
      actions.push({
        label: 'Yenidən Sinxronlaşdır',
        tone: 'sky' as const,
        onClick: onTriggerSync,
      });
    }
    const report = buildTopologyNodeDiagnostic({
      nodeId,
      state,
      telemetry: effectiveTelemetry,
      unresolvedErrorsCount,
      missingReceiptsCount,
      errorItems,
      onShowDeviceOnMap,
      onFindInAudit,
      onAutoFixAll,
      actions,
    });
    if (onInspectError) {
      onInspectError(report);
    } else if (onOpenErrors) {
      onOpenErrors();
    }
  };

  const nodeInteractiveProps = (nodeId: TopologyNodeId, state: LinkHealthState, label: string) => ({
    'data-testid': `topo-node-${nodeId}`,
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `${label} diaqnostikasını aç`,
    className: 'cursor-pointer focus:outline-none',
    onClick: () => openNodeDiagnostic(nodeId, state),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openNodeDiagnostic(nodeId, state);
      }
    },
  });

  const clientNodes = [
    {
      id: 'apple' as TopologyNodeId,
      y: 18,
      title: 'Apple iOS / Mac',
      state: appleNodeState,
      sub: appleOnline > 0 ? `${appleOnline} onlayn` : 'Çıxış yoxdur',
      meta: appleOnline > 0 ? `${telemetry.pingMs + 2} ms` : 'Gələcəkdə aktiv',
      accent: '#38BDF8',
    },
    {
      id: 'android' as TopologyNodeId,
      y: 98,
      title: 'Android Mobile',
      state: androidNodeState,
      sub: androidOnline > 0 ? `${androidOnline} onlayn` : '0 onlayn · Gözləyir',
      meta: androidOnline > 0 ? `${telemetry.pingMs + 4} ms` : 'Tətbiq gözlənilir',
      accent: '#34D399',
    },
    {
      id: 'pc_web' as TopologyNodeId,
      y: 178,
      title: 'PC / Web Browser',
      state: pcWebNodeState,
      sub: pcWebOnline > 0 ? `${pcWebOnline} onlayn` : '0 onlayn',
      meta: pcWebOnline > 0 ? `Gecikmə: ${telemetry.pingMs} ms` : 'Əlaqə yoxdur',
      accent: '#0EA5E9',
    },
  ];

  return (
    <div
      data-testid="admin-live-topology-card"
      data-topology-state={overallState}
      className="relative rounded-2xl bg-[#0C1626] border border-[#243B5A] p-2.5 lg:p-3 space-y-2.5 overflow-hidden"
    >
      <AdminCornerHelp k="topology_section" className="top-1.5 left-1.5" />

      {/* TOP HEADER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 pl-4 pb-2 border-b border-[#1A2F49]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <GitBranch className="w-4 h-4 text-sky-400 shrink-0" />
          <h3 className="font-display text-[11px] lg:text-xs font-black uppercase tracking-wider text-white">
            Canlı Sistem Topologiyası
          </h3>
          <span
            data-testid="admin-topology-overall-badge"
            className={`px-2 py-0.5 rounded-full border text-[9px] font-black shrink-0 ${overallBadgeClass}`}
          >
            {overallBadgeText}
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-[#0A1322] border border-[#243B5A] font-mono text-[9px] text-slate-300">
            [eu-central-1] · {slaPct}% SLA
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[9.5px]">
          <span
            data-testid="admin-topology-devices-pill"
            className="px-2 py-0.5 rounded-full bg-[#10233D] border border-sky-500/40 text-sky-200 font-bold"
          >
            Üzvlər: {registeredUsersCount} · {totalOnlineDevices} cihaz onlayn
          </span>
          <span className="hidden md:inline px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-bold text-[8.5px]">
            {refreshCadenceLabel}
          </span>
          {onTriggerSync && (
            <div className="relative">
              <AdminCornerHelp k="topology_refresh" className="top-0.5 left-0.5" />
              <button
                type="button"
                data-testid="admin-topology-refresh-btn"
                onClick={onTriggerSync}
                className="!min-w-0 h-6 pl-4 pr-2 rounded-lg bg-[#10233D] border border-sky-500/50 hover:border-sky-300 text-sky-200 text-[9px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" /> Yenilə
              </button>
            </div>
          )}
          <span className="font-mono font-bold text-emerald-300">{slaPct}% Up</span>
          <svg viewBox="0 0 46 16" className="w-11 h-4 shrink-0" aria-hidden="true">
            <polyline
              points={
                overallState === 'error'
                  ? '2,12 10,4 18,13 26,6 34,14 44,5'
                  : overallState === 'disconnected'
                    ? '2,13 44,13'
                    : '2,11 9,9 16,10 23,5 30,8 37,4 44,6'
              }
              fill="none"
              stroke={STATE_COLOR[overallState]}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* MAIN 2-COLUMN SPLIT: Blueprint Flow Canvas (Left) + 2x3 KPI Cards (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.82fr_1fr] gap-2.5 items-stretch">
        {/* LEFT: Blueprint Grid SVG Flow Diagram */}
        <div className="rounded-xl bg-[#07101C] border border-[#1C304A] p-1.5 flex flex-col justify-between gap-1 overflow-hidden">
          <svg
            viewBox="0 0 700 245"
            className="w-full h-auto max-h-[250px] block"
            role="img"
            aria-label="Canlı Sistem Topologiyası və bölmələr arası əlaqə sağlamlığı"
          >
            <defs>
              <pattern id="wlTopoGrid" width="22" height="22" patternUnits="userSpaceOnUse">
                <path d="M 22 0 L 0 0 0 22" fill="none" stroke="#132338" strokeWidth="0.7" />
              </pattern>
            </defs>
            <rect width="700" height="245" fill="url(#wlTopoGrid)" />

            {/* INDIVIDUAL PLATFORM -> GATEWAY CONNECTORS */}
            <path d="M 110 42 C 142 42, 134 114, 166 114" fill="none" {...linkStrokeProps(appleNodeState)} />
            <line x1="110" y1="122" x2="166" y2="122" {...linkStrokeProps(androidNodeState)} />
            <path d="M 110 202 C 142 202, 134 130, 166 130" fill="none" {...linkStrokeProps(pcWebNodeState)} />
            {pcWebNodeState === 'healthy' && (
              <circle cx="138" cy="166" r="2.8" fill={STATE_COLOR[pcWebNodeState]} className="wl-energy-dot" />
            )}
            {androidNodeState === 'healthy' && (
              <circle cx="138" cy="122" r="2.8" fill={STATE_COLOR[androidNodeState]} className="wl-energy-dot" />
            )}

            {/* Gateway -> App Server */}
            <line x1="256" y1="122" x2="294" y2="122" {...linkStrokeProps(gatewayState)} />
            <circle cx="275" cy="122" r="2.8" fill={STATE_COLOR[gatewayState]} className={gatewayState === 'healthy' ? 'wl-energy-dot' : undefined} />

            {/* App Server -> DB (top) & Redis (bottom) */}
            <path d="M 384 114 C 402 114, 402 68, 420 68" fill="none" {...linkStrokeProps(dbState)} />
            <path d="M 384 130 C 402 130, 402 176, 420 176" fill="none" {...linkStrokeProps(cacheState)} />

            {/* DB & Redis -> WebSocket Hub */}
            <path d="M 504 68 C 518 68, 514 114, 524 114" fill="none" {...linkStrokeProps(wsState)} />
            <path d="M 504 176 C 518 176, 514 130, 524 130" fill="none" {...linkStrokeProps(wsState)} />

            {/* WebSocket Hub -> Workers (top) & External API (bottom) */}
            <path d="M 594 114 C 606 114, 604 68, 614 68" fill="none" {...linkStrokeProps(workersState)} />
            <path d="M 594 130 C 606 130, 604 176, 614 176" fill="none" {...linkStrokeProps(externalApiState)} />

            {/* COL 1: 3 Real Client Platforms */}
            {clientNodes.map((node) => (
              <g key={node.id} {...nodeInteractiveProps(node.id, node.state, node.title)}>
                <rect
                  x="10"
                  y={node.y}
                  width="100"
                  height="48"
                  rx="10"
                  fill={node.state === 'disconnected' ? '#141B27' : '#0D1E34'}
                  stroke={node.state === 'healthy' ? node.accent : STATE_COLOR[node.state]}
                  strokeWidth="1.5"
                  strokeDasharray={node.state === 'disconnected' ? '4 3' : undefined}
                />
                <text x="60" y={node.y + 18} textAnchor="middle" fontSize="9.1" fontWeight="800" fill={node.state === 'disconnected' ? '#CBD5E1' : '#F1F5F9'}>
                  {node.title}
                </text>
                <text x="60" y={node.y + 31} textAnchor="middle" fontSize="8.0" fontWeight="700" fill={STATE_COLOR[node.state]}>
                  {node.sub}
                </text>
                <text x="60" y={node.y + 42} textAnchor="middle" fontSize="6.9" fill="#94A3B8">
                  {node.meta}
                </text>
              </g>
            ))}

            {/* COL 2: API Gateway */}
            <g {...nodeInteractiveProps('gateway', gatewayState, 'API Gateway')}>
              <rect
                x="166"
                y="90"
                width="90"
                height="64"
                rx="11"
                fill={STATE_BG[gatewayState]}
                stroke={gatewayState === 'healthy' ? '#FBBF24' : STATE_COLOR[gatewayState]}
                strokeWidth="1.7"
              />
              <text x="211" y="110" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#FEF3C7">
                API Gateway
              </text>
              <text x="211" y="124" textAnchor="middle" fontSize="8.8" fontWeight="800" fill={STATE_COLOR[gatewayState]}>
                {telemetry.reqPerSec} req/s
              </text>
              <rect x="178" y="131" width="66" height="4" rx="2" fill="#1E293B" />
              <rect
                x="178"
                y="131"
                width={Math.min(66, Math.max(10, telemetry.reqPerSec * 12))}
                height="4"
                rx="2"
                fill={gatewayState === 'healthy' ? '#FBBF24' : STATE_COLOR[gatewayState]}
              />
              <text x="211" y="146" textAnchor="middle" fontSize="7.2" fill="#CBD5E1">
                {gatewayState === 'error'
                  ? '⚠ HTTP 5xx'
                  : gatewayState === 'disconnected'
                    ? '✕ Oflayn'
                    : `p95: ${telemetry.apiAvgMs} ms · OK`}
              </text>
            </g>

            {/* COL 3: App Server */}
            <g {...nodeInteractiveProps('app_server', serverState, 'App Server')}>
              <rect
                x="294"
                y="90"
                width="90"
                height="64"
                rx="11"
                fill={STATE_BG[serverState]}
                stroke={STATE_COLOR[serverState]}
                strokeWidth="1.7"
              />
              <text x="339" y="110" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#ECFDF5">
                App Server
              </text>
              <text x="339" y="124" textAnchor="middle" fontSize="7.9" fontWeight="700" fill="#CBD5E1">
                CPU {telemetry.cpuPercent}% · RAM {telemetry.ramPercent}%
              </text>
              <rect x="306" y="131" width="66" height="4" rx="2" fill="#1E293B" />
              <rect
                x="306"
                y="131"
                width={Math.min(66, Math.max(8, Math.round((telemetry.cpuPercent / 100) * 66)))}
                height="4"
                rx="2"
                fill={STATE_COLOR[serverState]}
              />
              <text x="339" y="146" textAnchor="middle" fontSize="7.4" fontWeight="700" fill={STATE_COLOR[serverState]}>
                {STATE_LABEL[serverState]}
              </text>
            </g>

            {/* COL 4 TOP: PostgreSQL DB */}
            <g {...nodeInteractiveProps('db', dbState, 'Baza (DB)')}>
              <rect
                x="420"
                y="40"
                width="84"
                height="56"
                rx="10"
                fill={STATE_BG[dbState]}
                stroke={dbState === 'healthy' ? '#60A5FA' : STATE_COLOR[dbState]}
                strokeWidth="1.6"
              />
              <text x="462" y="59" textAnchor="middle" fontSize="9" fontWeight="800" fill="#DBEAFE">
                Baza (DB)
              </text>
              <text x="462" y="72" textAnchor="middle" fontSize="8.2" fontWeight="700" fill={STATE_COLOR[dbState]}>
                {telemetry.dbLatencyMs} ms
              </text>
              <text x="462" y="85" textAnchor="middle" fontSize="7.2" fill="#93C5FD">
                {telemetry.dbHealthPercent}% Up
              </text>
            </g>

            {/* COL 4 BOTTOM: Redis / Sync Cache */}
            <g {...nodeInteractiveProps('redis', cacheState, 'Redis Keş')}>
              <rect
                x="420"
                y="148"
                width="84"
                height="56"
                rx="10"
                fill={STATE_BG[cacheState]}
                stroke={cacheState === 'healthy' ? '#2DD4BF' : STATE_COLOR[cacheState]}
                strokeWidth="1.6"
              />
              <text x="462" y="167" textAnchor="middle" fontSize="9" fontWeight="800" fill="#CCFBF1">
                Redis Keş
              </text>
              <text x="462" y="180" textAnchor="middle" fontSize="8.2" fontWeight="700" fill={STATE_COLOR[cacheState]}>
                {telemetry.cacheHitRatePercent}% Hit
              </text>
              <text x="462" y="193" textAnchor="middle" fontSize="7.2" fill="#5EEAD4">
                {telemetry.cacheLatencyMs} ms
              </text>
            </g>

            {/* COL 5: WebSocket Hub */}
            <g {...nodeInteractiveProps('ws_hub', wsState, 'WS Hub')}>
              <rect
                x="524"
                y="90"
                width="70"
                height="64"
                rx="11"
                fill={STATE_BG[wsState]}
                stroke={wsState === 'healthy' ? '#38BDF8' : STATE_COLOR[wsState]}
                strokeWidth="1.7"
              />
              <text x="559" y="110" textAnchor="middle" fontSize="8.8" fontWeight="800" fill="#E0F2FE">
                WS Hub
              </text>
              <text x="559" y="125" textAnchor="middle" fontSize="8.1" fontWeight="700" fill={STATE_COLOR[wsState]}>
                {wsState === 'disconnected' ? 'Kəsildi' : `${totalOnlineDevices} bağlı`}
              </text>
              <text x="559" y="141" textAnchor="middle" fontSize="7.1" fill="#94A3B8">
                {telemetry.pingMs} ms ping
              </text>
            </g>

            {/* COL 6 TOP: Workers / Queue */}
            <g {...nodeInteractiveProps('workers', workersState, 'Workers')}>
              <rect
                x="614"
                y="40"
                width="76"
                height="56"
                rx="10"
                fill={STATE_BG[workersState]}
                stroke={workersState === 'healthy' ? '#818CF8' : STATE_COLOR[workersState]}
                strokeWidth="1.5"
              />
              <text x="652" y="59" textAnchor="middle" fontSize="8.8" fontWeight="800" fill="#E0E7FF">
                Workers
              </text>
              <text x="652" y="72" textAnchor="middle" fontSize="7.8" fontWeight="700" fill={STATE_COLOR[workersState]}>
                {missingReceiptsCount > 0 ? `${missingReceiptsCount} gözləyir` : '0 backlog'}
              </text>
              <text x="652" y="85" textAnchor="middle" fontSize="7" fill="#A5B4FC">
                {STATE_LABEL[workersState]}
              </text>
            </g>

            {/* COL 6 BOTTOM: External / OSRM API */}
            <g {...nodeInteractiveProps('external_api', externalApiState, 'Xarici API')}>
              <rect
                x="614"
                y="148"
                width="76"
                height="56"
                rx="10"
                fill={STATE_BG[externalApiState]}
                stroke={STATE_COLOR[externalApiState]}
                strokeWidth="1.5"
              />
              <text x="652" y="167" textAnchor="middle" fontSize="8.4" fontWeight="800" fill="#ECFDF5">
                Xarici API
              </text>
              <text x="652" y="180" textAnchor="middle" fontSize="7.8" fontWeight="700" fill={STATE_COLOR[externalApiState]}>
                {externalApiState === 'error'
                  ? `⚠ ${unresolvedErrorsCount} xəta`
                  : externalApiState === 'disconnected'
                    ? '✕ Oflayn'
                    : 'Onlayn'}
              </text>
              <text x="652" y="193" textAnchor="middle" fontSize="7" fill="#94A3B8">
                OSRM / Sync
              </text>
            </g>
          </svg>

          {/* Compact Health Legend & Error Alert Link */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#0A1322] border border-[#172840] text-[9px]">
            <div className="flex flex-wrap items-center gap-2.5 text-slate-300 font-semibold">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> Normal
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400" /> Yükdə / Pis
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" /> Xəta
              </span>
              <span className="inline-flex items-center gap-1">
                <WifiOff className="w-2.5 h-2.5 text-slate-400" /> Əlaqə yoxdur
              </span>
              <span className="text-slate-500 hidden sm:inline">· Qovşağa toxun → diaqnostika</span>
            </div>
            {issueCount > 0 ? (
              <button
                type="button"
                data-testid="admin-topology-issue-btn"
                onClick={() => openNodeDiagnostic('error_rate', overallState)}
                className="!min-w-0 text-[9px] font-black text-amber-300 hover:underline cursor-pointer"
              >
                {issueCount} bölmədə diqqət / xəta →
              </button>
            ) : (
              <span className="text-emerald-300 font-bold">Bütün əlaqələr sinxrondur ✓</span>
            )}
          </div>
        </div>

        {/* RIGHT: 2x3 Live Telemetry Cards (each with standalone ? help) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="relative rounded-xl bg-[#0B1526] border border-sky-500/40 p-2.5 pl-4 flex flex-col justify-between">
            <AdminCornerHelp k="topo_kpi_users" className="top-1 left-1" />
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-400" /> Üzvlər / Cihaz
            </span>
            <p className="text-base font-black font-mono text-white tabular-nums">
              {registeredUsersCount} / {totalOnlineDevices}
            </p>
            <p className="text-[8.5px] text-slate-300 leading-tight">
              PC: {pcWebOnline} · And: {androidOnline} · Apple: {appleOnline}
            </p>
          </div>

          <div className="relative rounded-xl bg-[#0B1526] border border-amber-500/40 p-2.5 pl-4 flex flex-col justify-between">
            <AdminCornerHelp k="topo_kpi_gateway" className="top-1 left-1" />
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Gateway
            </span>
            <p className="text-sm font-black font-mono text-amber-300 tabular-nums">
              {telemetry.reqPerSec} r/s · {STATE_LABEL[gatewayState]}
            </p>
            <p className="text-[9px] text-slate-400">
              p95: {telemetry.apiAvgMs} ms · {gatewayState === 'error' ? 'HTTP 5xx' : 'HTTP 200'}
            </p>
          </div>

          <div className="relative rounded-xl bg-[#0B1526] border border-blue-500/40 p-2.5 pl-4 flex flex-col justify-between">
            <AdminCornerHelp k="topo_kpi_db" className="top-1 left-1" />
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-blue-400" /> DB Sağlamlıq
            </span>
            <p className="text-sm font-black font-mono text-emerald-300 tabular-nums">
              {telemetry.dbHealthPercent}% · {telemetry.dbLatencyMs} ms
            </p>
            <p className="text-[9px] text-slate-400">
              {telemetry.dbQueriesPerSec}/s sorğu · {STATE_LABEL[dbState]}
            </p>
          </div>

          <div className="relative rounded-xl bg-[#0B1526] border border-teal-500/40 p-2.5 pl-4 flex flex-col justify-between">
            <AdminCornerHelp k="topo_kpi_cache" className="top-1 left-1" />
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-teal-400" /> Keş &amp; WS
            </span>
            <p className="text-sm font-black font-mono text-teal-300 tabular-nums">
              {telemetry.cacheHitRatePercent}% · {totalOnlineDevices}
            </p>
            <p className="text-[9px] text-slate-400">
              Ping: {telemetry.pingMs} ms · Hesab: {onlineUsersCount}
            </p>
          </div>

          <div className="relative">
            <AdminCornerHelp k="topo_kpi_errors" className="top-1 left-1" />
            <button
              type="button"
              data-testid="admin-topology-error-card"
              onClick={() => openNodeDiagnostic('error_rate', totalIssues > 0 ? 'error' : 'healthy')}
              className={`w-full h-full text-left rounded-xl bg-[#0B1526] border p-2.5 pl-4 flex flex-col justify-between cursor-pointer transition-colors ${
                totalIssues > 0
                  ? 'border-rose-500/75 hover:border-rose-400'
                  : 'border-emerald-500/35 hover:border-emerald-400'
              }`}
            >
              <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
                <AlertTriangle
                  className={`w-3.5 h-3.5 ${totalIssues > 0 ? 'text-rose-400' : 'text-emerald-400'}`}
                />
                Xəta / 5xx Dərəcəsi
              </span>
              <p
                className={`text-sm font-black font-mono tabular-nums ${
                  totalIssues > 0 ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {errorRatePct.toFixed(2)}%
              </p>
              <p className="text-[9px] text-slate-400">
                {totalIssues === 0 ? '0 xəta · Diaqnostika →' : `${totalIssues} açıq xəta · Həll et →`}
              </p>
            </button>
          </div>

          <div className="relative rounded-xl bg-[#0B1526] border border-emerald-500/40 p-2.5 pl-4 flex flex-col justify-between">
            <AdminCornerHelp k="topo_kpi_uptime" className="top-1 left-1" />
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-emerald-400" /> Uptime &amp; Yük
            </span>
            <p className="text-sm font-black font-mono text-white tabular-nums inline-flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-400 shrink-0" />
              {slaPct}% · {loadRatio}
            </p>
            <p className="text-[9px] text-slate-400">
              CPU {telemetry.cpuPercent}% · RAM {telemetry.ramPercent}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
