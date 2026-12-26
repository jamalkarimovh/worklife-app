import { GitBranch } from 'lucide-react';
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
  const gatewayStatus = telemetry.pingMs > 180 ? 'Yükdə' : 'Normal';

  return (
    <div
      data-testid="admin-live-topology-card"
      className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-2 sm:p-2.5 space-y-1.5 relative overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitBranch className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <h3 className="font-display text-[9.5px] font-black uppercase tracking-wider text-white truncate">
            Canlı Sistem Topologiyası və Məlumat Axını
          </h3>
        </div>
        <span className="sr-only">
          Üzvlər: {registeredUsersCount} Onlayn: {onlineUsersCount}
        </span>
      </div>

      {/* 1-to-1 Horizontal Branching SVG Architecture: Main spine cleanly at y=66, DB above y<=55, Redis below y>=77 */}
      <div className="rounded-xl bg-[#0E1729] border border-[#293A57] p-1 sm:p-1.5 relative overflow-hidden">
        <svg
          viewBox="0 0 368 124"
          className="w-full h-auto overflow-hidden"
          role="img"
          aria-label="Canlı Sistem Topologiyası"
        >
          <defs>
            <filter id="wlTopoGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.2" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="wlTopoCenterAura" cx="50%" cy="54%" r="50%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
              <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#070D19" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="wlConnBlueGold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
            <linearGradient id="wlConnGoldGreen" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>

          {/* Center ambient matte backdrop */}
          <ellipse cx="204" cy="66" rx="135" ry="52" fill="#0B1424" opacity="0.55" />

          {/* SOLID LUMINOUS CONNECTORS WITH GLOWING ENERGY BEADS (ZERO TEXT COLLISION!) */}
          {/* 1. Mobil Tətbiq -> API Gateway (y=66) */}
          <line
            x1="44"
            y1="66"
            x2="80"
            y2="66"
            stroke="url(#wlConnBlueGold)"
            strokeWidth="1.5"
           
          />
          <circle cx="58" cy="66" r="2.2" fill="#BAE6FD" className="wl-energy-dot" />
          <polygon points="79,63 85,66 79,69" fill="#FBBF24" />

          {/* 2. API Gateway -> Əsas Server (y=66) */}
          <line
            x1="116"
            y1="66"
            x2="152"
            y2="66"
            stroke="url(#wlConnGoldGreen)"
            strokeWidth="1.5"
           
          />
          <circle cx="132" cy="66" r="2.2" fill="#FDE68A" className="wl-energy-dot" />
          <polygon points="151,63 157,66 151,69" fill="#34D399" />

          {/* 3. Əsas Server -> Verilənlər Bazası (upper smooth S-curve above text) */}
          <path
            d="M 188 60 C 210 60, 212 18, 236 18"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.4"
           
          />
          <circle cx="212" cy="39" r="2.1" fill="#BAE6FD" className="wl-energy-dot" />
          <polygon points="235,15 241,18 235,21" fill="#38BDF8" />

          {/* 4. Əsas Server -> Redis Keş (lower smooth S-curve into bottom node) */}
          <path
            d="M 188 71 C 210 71, 212 89, 236 89"
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="1.4"
           
          />
          <circle cx="212" cy="80" r="2.1" fill="#99F6E4" className="wl-energy-dot" />
          <polygon points="235,86 241,89 235,92" fill="#2DD4BF" />

          {/* 5. Empty Corridor Spine (y=66, clears DB y=55 above and Redis y=77 below!) -> WebSocket */}
          <line
            x1="188"
            y1="66"
            x2="314"
            y2="66"
            stroke="#34D399"
            strokeWidth="1.25"
            opacity="0.85"
           
          />
          <circle cx="255" cy="66" r="2" fill="#6EE7B7" className="wl-energy-dot" />

          {/* 6. DB -> WebSocket & Redis -> WebSocket smooth merge */}
          <path
            d="M 270 18 C 292 18, 294 60, 314 60"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.25"
            opacity="0.82"
          />
          <path
            d="M 270 89 C 292 89, 294 71, 314 71"
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="1.25"
            opacity="0.82"
          />
          <polygon points="313,63 319,66 313,69" fill="#38BDF8" />

          {/* NODE 1: Mobil Tətbiq */}
          <g>
            <rect
              x="14"
              y="52"
              width="28"
              height="28"
              rx="7.5"
              fill="#0D1E35"
              stroke="#38BDF8"
              strokeWidth="1.35"
             
            />
            <rect x="23.5" y="58" width="9" height="15.5" rx="1.8" fill="none" stroke="#7DD3FC" strokeWidth="1.4" />
            <circle cx="28" cy="70.5" r="0.9" fill="#7DD3FC" />
            <text x="28" y="89" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#F8FAFC">
              Mobil Tətbiq
            </text>
            <text x="28" y="96.5" textAnchor="middle" fontSize="5.3" fill="#94A3B8">
              İstifadəçi: {registeredUsersCount}
            </text>
            <text x="28" y="103.5" textAnchor="middle" fontSize="5.3" fill="#7DD3FC" fontWeight="700">
              {onlineUsersCount} onlayn
            </text>
          </g>

          {/* NODE 2: API Gateway */}
          <g>
            <rect
              x="86"
              y="52"
              width="28"
              height="28"
              rx="7.5"
              fill="#1E1B16"
              stroke="#FBBF24"
              strokeWidth="1.35"
             
            />
            <path
              d="M100 58 L106.5 60.8 V66 C106.5 69.5 103.8 72.3 100 74 C96.2 72.3 93.5 69.5 93.5 66 V60.8 Z"
              fill="none"
              stroke="#FDE047"
              strokeWidth="1.3"
            />
            <polyline points="97.2,66 99.4,68.2 103.4,63.8" fill="none" stroke="#FDE047" strokeWidth="1.3" />
            <text x="100" y="89" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#F8FAFC">
              API Gateway
            </text>
            <text x="100" y="96.5" textAnchor="middle" fontSize="5.3" fill="#FDE047" fontWeight="700">
              {telemetry.reqPerSec} req/s
            </text>
            <text x="100" y="103.5" textAnchor="middle" fontSize="5.3" fill="#34D399" fontWeight="700">
              {gatewayStatus}
            </text>
          </g>

          {/* NODE 3: Əsas Server */}
          <g>
            <rect
              x="158"
              y="52"
              width="28"
              height="28"
              rx="7.5"
              fill="#0B2220"
              stroke="#34D399"
              strokeWidth="1.45"
             
            />
            <rect x="165" y="59" width="14" height="5.5" rx="1.4" fill="none" stroke="#6EE7B7" strokeWidth="1.2" />
            <rect x="165" y="67" width="14" height="5.5" rx="1.4" fill="none" stroke="#6EE7B7" strokeWidth="1.2" />
            <circle cx="168" cy="61.7" r="0.9" fill="#34D399" />
            <circle cx="168" cy="69.7" r="0.9" fill="#34D399" />
            <text x="172" y="89" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#F8FAFC">
              Əsas Server
            </text>
            <text x="172" y="96" textAnchor="middle" fontSize="5.3" fill="#CBD5E1">
              CPU {telemetry.cpuPercent}%
            </text>
            <text x="172" y="103" textAnchor="middle" fontSize="5.3" fill="#CBD5E1">
              RAM {telemetry.ramPercent}%
            </text>
            <text x="172" y="110" textAnchor="middle" fontSize="5.3" fill="#34D399" fontWeight="700">
              Sürət: Optimal
            </text>
          </g>

          {/* NODE 4 (TOP BRANCH): Verilənlər Bazası — strictly y<=55, ZERO overlap with y=66 spine */}
          <g>
            <rect
              x="242"
              y="5"
              width="26"
              height="25"
              rx="7"
              fill="#0E2038"
              stroke="#60A5FA"
              strokeWidth="1.35"
             
            />
            <ellipse cx="255" cy="13" rx="6" ry="2.2" fill="none" stroke="#93C5FD" strokeWidth="1.2" />
            <path d="M249 13 V22 C249 24 261 24 261 22 V13" fill="none" stroke="#93C5FD" strokeWidth="1.2" />
            <text x="255" y="38.5" textAnchor="middle" fontSize="5.5" fontWeight="800" fill="#F8FAFC">
              Verilənlər Bazası
            </text>
            <text x="255" y="46" textAnchor="middle" fontSize="5.1" fill="#93C5FD">
              {telemetry.dbLatencyMs} ms
            </text>
            <text x="255" y="53.5" textAnchor="middle" fontSize="5.1" fill="#34D399" fontWeight="700">
              {telemetry.dbHealthPercent}% Sağlamlıq
            </text>
          </g>

          {/* NODE 5 (BOTTOM BRANCH): Redis / Sync Keş — strictly y>=77 */}
          <g>
            <rect
              x="242"
              y="77"
              width="26"
              height="24"
              rx="7"
              fill="#0A2322"
              stroke="#2DD4BF"
              strokeWidth="1.35"
             
            />
            <polygon
              points="256,83 250.5,90.5 255,90.5 253.8,97 259.5,89 255,89"
              fill="none"
              stroke="#5EEAD4"
              strokeWidth="1.2"
            />
            <text x="255" y="109" textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#F8FAFC">
              Redis Keş
            </text>
            <text x="255" y="116.5" textAnchor="middle" fontSize="5.1" fill="#5EEAD4">
              {telemetry.cacheHitRatePercent}% Hit · {telemetry.cacheLatencyMs} ms
            </text>
          </g>

          {/* NODE 6 (RIGHT): WebSocket Server */}
          <g>
            <rect
              x="320"
              y="52"
              width="28"
              height="28"
              rx="7.5"
              fill="#111F39"
              stroke="#38BDF8"
              strokeWidth="1.35"
             
            />
            <circle cx="334" cy="65.5" r="2" fill="#7DD3FC" />
            <path d="M328.5 61 A7.5 7.5 0 0 0 328.5 70 M339.5 61 A7.5 7.5 0 0 1 339.5 70" fill="none" stroke="#7DD3FC" strokeWidth="1.2" />
            <path d="M325.5 58 A11 11 0 0 0 325.5 73 M342.5 58 A11 11 0 0 1 342.5 73" fill="none" stroke="#38BDF8" strokeWidth="1" opacity="0.7" />
            <text x="334" y="89" textAnchor="middle" fontSize="6" fontWeight="800" fill="#F8FAFC">
              WebSocket
            </text>
            <text x="334" y="96.5" textAnchor="middle" fontSize="5.2" fill="#7DD3FC" fontWeight="700">
              {telemetry.sseConnected ? 'Aktiv' : 'Sinxron'} · {telemetry.wsActiveConnections} bağlı
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
