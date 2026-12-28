import { Activity, Database, GitBranch, Radio, Users, Zap } from 'lucide-react';
import type { LiveTelemetrySnapshot } from '../../services/liveTelemetry.ts';

interface AdminLiveTopologyCardProps {
  telemetry: LiveTelemetrySnapshot;
  registeredUsersCount: number;
  onlineUsersCount: number;
}

export function AdminLiveTopologyCard({
  telemetry,
  registeredUsersCount,
  onlineUsersCount,
}: AdminLiveTopologyCardProps) {
  const gatewayStatus = telemetry.pingMs > 180 ? 'Yükdə' : 'Optimal';

  return (
    <div
      data-testid="admin-live-topology-card"
      className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-2.5 lg:p-3 space-y-2 relative overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitBranch className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <h3 className="font-display text-[10px] lg:text-xs font-black uppercase tracking-wider text-white truncate">
            Canlı Sistem Topologiyası
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[9px] font-extrabold shrink-0">
          Üzvlər: {registeredUsersCount} · {onlineUsersCount} onlayn
        </span>
      </div>

      {/* Compact Modern 2-Column Split: Sleek Horizontal Pipeline (Left) + 2x2 Live Telemetry Summary (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-2 items-stretch">
        <div className="rounded-xl bg-[#0B1324] border border-[#1E3350] px-2 py-1.5 flex items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 540 108"
            className="w-full max-h-[112px] h-auto block overflow-visible"
            role="img"
            aria-label="Canlı Sistem Topologiyası"
          >
            <defs>
              <linearGradient id="wlPipeCyanGold" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#FBBF24" />
              </linearGradient>
              <linearGradient id="wlPipeGoldGreen" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient id="wlPipeGreenTeal" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#2DD4BF" />
              </linearGradient>
            </defs>

            {/* Connectors */}
            <line x1="78" y1="54" x2="140" y2="54" stroke="url(#wlPipeCyanGold)" strokeWidth="2.2" />
            <circle cx="108" cy="54" r="3" fill="#BAE6FD" className="wl-energy-dot" />
            <polygon points="138,50 146,54 138,58" fill="#FBBF24" />

            <line x1="214" y1="54" x2="274" y2="54" stroke="url(#wlPipeGoldGreen)" strokeWidth="2.2" />
            <circle cx="244" cy="54" r="3" fill="#FDE68A" className="wl-energy-dot" />
            <polygon points="272,50 280,54 272,58" fill="#34D399" />

            {/* Branch to DB (top) & Redis (bottom) */}
            <path d="M 342 46 C 362 46, 362 24, 382 24" fill="none" stroke="#60A5FA" strokeWidth="1.8" />
            <path d="M 342 62 C 362 62, 362 84, 382 84" fill="none" stroke="#2DD4BF" strokeWidth="1.8" />
            <line x1="342" y1="54" x2="458" y2="54" stroke="url(#wlPipeGreenTeal)" strokeWidth="1.8" strokeDasharray="4 3" />
            <path d="M 438 24 C 452 24, 452 46, 462 46" fill="none" stroke="#60A5FA" strokeWidth="1.5" opacity="0.8" />
            <path d="M 438 84 C 452 84, 452 62, 462 62" fill="none" stroke="#2DD4BF" strokeWidth="1.5" opacity="0.8" />

            {/* Node 1: Mobil / Web */}
            <g>
              <rect x="8" y="30" width="70" height="48" rx="12" fill="#0F223A" stroke="#38BDF8" strokeWidth="1.6" />
              <text x="43" y="51" textAnchor="middle" fontSize="10" fontWeight="800" fill="#E0F2FE">
                Mobil / Web
              </text>
              <text x="43" y="65" textAnchor="middle" fontSize="9" fontWeight="700" fill="#38BDF8">
                {onlineUsersCount} onlayn
              </text>
            </g>

            {/* Node 2: API Gateway */}
            <g>
              <rect x="146" y="30" width="68" height="48" rx="12" fill="#201C12" stroke="#FBBF24" strokeWidth="1.6" />
              <text x="180" y="51" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FEF3C7">
                Gateway
              </text>
              <text x="180" y="65" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FDE047">
                {telemetry.reqPerSec} req/s
              </text>
            </g>

            {/* Node 3: Əsas Server */}
            <g>
              <rect x="280" y="30" width="64" height="48" rx="12" fill="#0D2621" stroke="#34D399" strokeWidth="1.8" />
              <text x="312" y="51" textAnchor="middle" fontSize="10" fontWeight="800" fill="#D1FAE5">
                Server
              </text>
              <text x="312" y="65" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#34D399">
                CPU {telemetry.cpuPercent}%
              </text>
            </g>

            {/* Node 4: DB (Top) */}
            <g>
              <rect x="382" y="6" width="56" height="36" rx="10" fill="#0E2038" stroke="#60A5FA" strokeWidth="1.5" />
              <text x="410" y="22" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#DBEAFE">
                DB
              </text>
              <text x="410" y="34" textAnchor="middle" fontSize="8.2" fontWeight="700" fill="#93C5FD">
                {telemetry.dbLatencyMs} ms
              </text>
            </g>

            {/* Node 5: Redis (Bottom) */}
            <g>
              <rect x="382" y="66" width="56" height="36" rx="10" fill="#0A2322" stroke="#2DD4BF" strokeWidth="1.5" />
              <text x="410" y="82" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#CCFBF1">
                Redis
              </text>
              <text x="410" y="94" textAnchor="middle" fontSize="8.2" fontWeight="700" fill="#5EEAD4">
                {telemetry.cacheHitRatePercent}% Hit
              </text>
            </g>

            {/* Node 6: WebSocket */}
            <g>
              <rect x="462" y="30" width="70" height="48" rx="12" fill="#12213D" stroke="#38BDF8" strokeWidth="1.6" />
              <text x="497" y="51" textAnchor="middle" fontSize="9.8" fontWeight="800" fill="#E0F2FE">
                WebSocket
              </text>
              <text x="497" y="65" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#7DD3FC">
                {telemetry.wsActiveConnections} bağlı
              </text>
            </g>
          </svg>
        </div>

        {/* Compact 2x2 Live Telemetry Summary */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-xl bg-[#0B1324] border border-sky-500/35 px-2.5 py-2 flex flex-col justify-between">
            <span className="text-[9px] font-bold text-slate-400 inline-flex items-center gap-1">
              <Users className="w-3 h-3 text-sky-400" /> Üzvlər / Onlayn
            </span>
            <p className="text-sm font-black font-mono text-sky-300 tabular-nums">
              {registeredUsersCount} / {onlineUsersCount}
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1324] border border-amber-500/35 px-2.5 py-2 flex flex-col justify-between">
            <span className="text-[9px] font-bold text-slate-400 inline-flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" /> Gateway
            </span>
            <p className="text-xs font-black font-mono text-amber-300 tabular-nums">
              {telemetry.reqPerSec} r/s · {gatewayStatus}
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1324] border border-blue-500/35 px-2.5 py-2 flex flex-col justify-between">
            <span className="text-[9px] font-bold text-slate-400 inline-flex items-center gap-1">
              <Database className="w-3 h-3 text-blue-400" /> DB Sağlamlıq
            </span>
            <p className="text-xs font-black font-mono text-emerald-300 tabular-nums">
              {telemetry.dbHealthPercent}% · {telemetry.dbLatencyMs} ms
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1324] border border-teal-500/35 px-2.5 py-2 flex flex-col justify-between">
            <span className="text-[9px] font-bold text-slate-400 inline-flex items-center gap-1">
              <Radio className="w-3 h-3 text-teal-400" /> Keş &amp; WS
            </span>
            <p className="text-xs font-black font-mono text-teal-300 tabular-nums inline-flex items-center gap-1">
              <Activity className="w-3 h-3 shrink-0" />
              {telemetry.cacheHitRatePercent}% · {telemetry.wsActiveConnections}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
