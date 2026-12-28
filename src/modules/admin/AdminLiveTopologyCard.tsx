import {
  Activity,
  AlertTriangle,
  Database,
  Gauge,
  GitBranch,
  Radio,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { LiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

type LinkHealthState = 'healthy' | 'degraded' | 'error' | 'disconnected';

interface AdminLiveTopologyCardProps {
  telemetry: LiveTelemetrySnapshot;
  registeredUsersCount: number;
  onlineUsersCount: number;
  unresolvedErrorsCount?: number;
  missingReceiptsCount?: number;
  onlinePlatformSplit?: { ios: number; android: number; web: number };
  onOpenErrors?: () => void;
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
  onOpenErrors,
}: AdminLiveTopologyCardProps) {
  const isBrowserOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const totalIssues = unresolvedErrorsCount + missingReceiptsCount;

  // Real-time node & inter-node link health evaluation
  const clientState: LinkHealthState = !isBrowserOnline
    ? 'disconnected'
    : telemetry.pingMs > 220
      ? 'degraded'
      : 'healthy';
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
    : !telemetry.sseConnected && telemetry.wsActiveConnections === 0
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

  const allStates: LinkHealthState[] = [
    clientState,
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
    : allStates.includes('error')
      ? 'error'
      : allStates.includes('degraded')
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

  const iosOnline = onlinePlatformSplit?.ios ?? Math.floor(onlineUsersCount * 0.25);
  const androidOnline = onlinePlatformSplit?.android ?? Math.floor(onlineUsersCount * 0.45);
  const webOnline = onlinePlatformSplit?.web ?? Math.max(0, onlineUsersCount - iosOnline - androidOnline);

  const linkStrokeProps = (state: LinkHealthState) => ({
    stroke: STATE_COLOR[state],
    strokeWidth: state === 'error' ? 2.4 : 1.7,
    strokeDasharray: state === 'disconnected' ? '5 4' : state === 'error' ? '6 2' : undefined,
    opacity: state === 'disconnected' ? 0.65 : 0.92,
  });

  const issueCount = allStates.filter((s) => s === 'error' || s === 'disconnected' || s === 'degraded').length;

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
          <span className="px-2 py-0.5 rounded-full bg-[#10233D] border border-sky-500/40 text-sky-200 font-bold">
            Üzvlər: {registeredUsersCount} · {onlineUsersCount} onlayn
          </span>
          <span className="hidden md:inline text-slate-400">Yeniləndi: İndi</span>
          <span className="font-mono font-bold text-emerald-300">{slaPct}% Up</span>
          {/* Mini Live Sparkline */}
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
                <path
                  d="M 22 0 L 0 0 0 22"
                  fill="none"
                  stroke="#132338"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect width="700" height="245" fill="url(#wlTopoGrid)" />

            {/* CONNECTORS (Live Colored by Link Health: healthy / degraded / error / disconnected) */}
            <path d="M 110 42 C 142 42, 134 122, 166 122" fill="none" {...linkStrokeProps(clientState)} />
            <line x1="110" y1="122" x2="166" y2="122" {...linkStrokeProps(clientState)} />
            <path d="M 110 202 C 142 202, 134 122, 166 122" fill="none" {...linkStrokeProps(clientState)} />
            <circle cx="138" cy="122" r="2.8" fill={STATE_COLOR[clientState]} className={clientState === 'healthy' ? 'wl-energy-dot' : undefined} />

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

            {/* COL 1: 3 Client Platforms */}
            {[
              { y: 18, title: 'Apple iOS / Mac', sub: `${iosOnline} onlayn`, meta: `${telemetry.pingMs + 2} ms`, stroke: '#38BDF8' },
              { y: 98, title: 'Android Mobile', sub: `${androidOnline} onlayn`, meta: `${telemetry.pingMs + 4} ms`, stroke: '#34D399' },
              { y: 178, title: 'PC / Web Browser', sub: `${webOnline} onlayn`, meta: `${telemetry.pingMs} ms`, stroke: '#0EA5E9' },
            ].map((node) => (
              <g key={node.title}>
                <rect
                  x="10"
                  y={node.y}
                  width="100"
                  height="48"
                  rx="10"
                  fill={clientState === 'disconnected' ? '#181E2B' : '#0D1E34'}
                  stroke={clientState === 'healthy' ? node.stroke : STATE_COLOR[clientState]}
                  strokeWidth="1.5"
                />
                <text x="60" y={node.y + 19} textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#F1F5F9">
                  {node.title}
                </text>
                <text x="60" y={node.y + 32} textAnchor="middle" fontSize="8.2" fontWeight="700" fill={STATE_COLOR[clientState]}>
                  {clientState === 'disconnected' ? '✕ Əlaqə yoxdur' : node.sub}
                </text>
                <text x="60" y={node.y + 43} textAnchor="middle" fontSize="7.2" fill="#94A3B8">
                  Gecikmə: {node.meta}
                </text>
              </g>
            ))}

            {/* COL 2: API Gateway */}
            <g>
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
            <g>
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
            <g>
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
            <g>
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
            <g>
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
                {wsState === 'disconnected' ? 'Kəsildi' : `${telemetry.wsActiveConnections} bağlı`}
              </text>
              <text x="559" y="141" textAnchor="middle" fontSize="7.1" fill="#94A3B8">
                {telemetry.pingMs} ms ping
              </text>
            </g>

            {/* COL 6 TOP: Workers / Queue */}
            <g>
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
            <g>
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
            </div>
            {issueCount > 0 && onOpenErrors ? (
              <button
                type="button"
                onClick={onOpenErrors}
                className="!min-w-0 text-[9px] font-black text-amber-300 hover:underline cursor-pointer"
              >
                {issueCount} bölmədə diqqət / xəta →
              </button>
            ) : (
              <span className="text-emerald-300 font-bold">Bütün əlaqələr sinxrondur ✓</span>
            )}
          </div>
        </div>

        {/* RIGHT: 2x3 Live Telemetry Cards */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-[#0B1526] border border-sky-500/40 p-2.5 flex flex-col justify-between">
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-400" /> Üzvlər / Onlayn
            </span>
            <p className="text-base font-black font-mono text-white tabular-nums">
              {registeredUsersCount} / {onlineUsersCount}
            </p>
            <p className="text-[9px] text-slate-400">
              {registeredUsersCount > 0
                ? `${Math.round((onlineUsersCount / registeredUsersCount) * 100)}% aktiv`
                : '0% aktiv'}
            </p>
          </div>

          <div className="rounded-xl bg-[#0B1526] border border-amber-500/40 p-2.5 flex flex-col justify-between">
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Gateway Throughput
            </span>
            <p className="text-sm font-black font-mono text-amber-300 tabular-nums">
              {telemetry.reqPerSec} r/s · {STATE_LABEL[gatewayState]}
            </p>
            <p className="text-[9px] text-slate-400">
              p95: {telemetry.apiAvgMs} ms · {gatewayState === 'error' ? 'HTTP 5xx' : 'HTTP 200'}
            </p>
          </div>

          <div className="rounded-xl bg-[#0B1526] border border-blue-500/40 p-2.5 flex flex-col justify-between">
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

          <div className="rounded-xl bg-[#0B1526] border border-teal-500/40 p-2.5 flex flex-col justify-between">
            <span className="text-[9.5px] font-bold text-slate-300 inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-teal-400" /> Keş &amp; WS
            </span>
            <p className="text-sm font-black font-mono text-teal-300 tabular-nums">
              {telemetry.cacheHitRatePercent}% · {telemetry.wsActiveConnections}
            </p>
            <p className="text-[9px] text-slate-400">
              Ping: {telemetry.pingMs} ms · {STATE_LABEL[wsState]}
            </p>
          </div>

          <div
            data-testid="admin-topology-error-card"
            className={`rounded-xl bg-[#0B1526] border p-2.5 flex flex-col justify-between ${
              totalIssues > 0 ? 'border-rose-500/70' : 'border-emerald-500/35'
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
              {totalIssues === 0 ? '0 xəta · 100% uğurlu' : `${totalIssues} açıq xəta / qaimə`}
            </p>
          </div>

          <div className="rounded-xl bg-[#0B1526] border border-emerald-500/40 p-2.5 flex flex-col justify-between">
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
