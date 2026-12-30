import { useId } from 'react';
import type { GaugeDisplayMode, GaugeZone } from './MatteSpeedometerPrimitives.tsx';
import {
  describeArc,
  polarToCartesian,
  resolveActiveZoneColor,
} from './MatteSpeedometerPrimitives.tsx';

export const QUANTUM_OVERVIEW_THEME_KEY = 'worklife_admin_quantum_overview_v1';

export function loadQuantumOverviewTheme(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(QUANTUM_OVERVIEW_THEME_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveQuantumOverviewTheme(enabled: boolean): boolean {
  if (typeof window !== 'undefined') {
    try {
      if (enabled) {
        window.localStorage.setItem(QUANTUM_OVERVIEW_THEME_KEY, '1');
      } else {
        window.localStorage.removeItem(QUANTUM_OVERVIEW_THEME_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }
  return enabled;
}

/**
 * Quantum Chrono-Cockpit 3D Dial Gauge (Micro & Wide Semicircle & Hero)
 * Multi-layered machined obsidian bezel, recessed deep optical cavity,
 * glowing plasma energy arc, precision laser ticks, realistic needle drop-shadow,
 * illuminated counterweight hub, and convex sapphire lens reflection.
 */
export function QuantumChronoSpeedometerSvg({
  ratio,
  valueText,
  zoneText,
  zones,
  variant,
  wideSemicircle = false,
  ariaLabel,
}: {
  ratio: number;
  valueText: string;
  zoneText?: string;
  zones: GaugeZone[];
  variant: 'big' | 'mini';
  wideSemicircle?: boolean;
  ariaLabel?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const clamped = Math.min(1, Math.max(0.03, ratio));
  const activeColor = resolveActiveZoneColor(clamped, zones);

  if (wideSemicircle) {
    const isBig = variant === 'big';
    const vw = isBig ? 360 : 220;
    const vh = isBig ? 222 : 138;
    const cx = isBig ? 180 : 110;
    const cy = isBig ? 164 : 98;
    const radius = isBig ? 136 : 76;
    const minA = -92;
    const maxA = 92;
    const needleDeg = minA + clamped * (maxA - minA);
    const tickCount = isBig ? 36 : 24;
    const majorLabels = isBig
      ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
      : ['0', '25', '50', '75', '100'];

    return (
      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        data-wide-semicircle="true"
        data-micro-gauge="true"
        data-quantum-gauge="dial"
        className={
          isBig
            ? 'w-full max-w-none h-auto block overflow-visible mx-auto'
            : 'w-full max-w-[280px] h-auto block overflow-visible mx-auto'
        }
        role={ariaLabel ? 'img' : undefined}
        aria-label={ariaLabel}
      >
        <defs>
          <radialGradient id={`qWell_${uid}`} cx="50%" cy="72%" r="72%">
            <stop offset="0%" stopColor="#0A192F" />
            <stop offset="55%" stopColor="#040B16" />
            <stop offset="100%" stopColor="#01040A" />
          </radialGradient>
          <linearGradient id={`qBezel_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.65" />
            <stop offset="35%" stopColor="#1E293B" stopOpacity="0.9" />
            <stop offset="70%" stopColor="#0F172A" stopOpacity="0.95" />
            <stop offset="100%" stopColor={activeColor} stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id={`qGlass_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="38%" stopColor="#BAE6FD" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`qNeedle_${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={activeColor} />
            <stop offset="55%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <filter id={`qGlow_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation={isBig ? '4.5' : '3'} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={`qShadow_${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy={isBig ? '4' : '2.5'} stdDeviation={isBig ? '3.5' : '2'} floodColor="#000000" floodOpacity="0.85" />
          </filter>
        </defs>

        {/* Outer 3D Machined Titanium Bezel Arc */}
        <path
          d={describeArc(cx, cy, radius + (isBig ? 15 : 9), minA - 2, maxA + 2)}
          fill="none"
          stroke={`url(#qBezel_${uid})`}
          strokeWidth={isBig ? '3.2' : '2.2'}
          strokeLinecap="round"
        />

        {/* Deep Recessed Optical Cavity */}
        <path
          d={`${describeArc(cx, cy, radius + (isBig ? 11 : 6.5), minA, maxA)} L ${cx - radius - (isBig ? 11 : 6.5)} ${cy} Z`}
          fill={`url(#qWell_${uid})`}
          opacity="0.96"
        />

        {/* Animated Orbital Holographic Telemetry Ring */}
        <path
          d={describeArc(cx, cy, radius + (isBig ? 9 : 5.2), minA, maxA)}
          fill="none"
          stroke={activeColor}
          strokeWidth={isBig ? '1.3' : '1'}
          strokeDasharray={isBig ? '10 8 2 8' : '6 5 1.5 5'}
          opacity="0.55"
          className="wl-quantum-orbit-dash"
        />

        {/* Recessed Dark Track Groove */}
        <path
          d={describeArc(cx, cy, radius, minA, maxA)}
          fill="none"
          stroke="#020611"
          strokeWidth={isBig ? '20' : '12.5'}
          strokeLinecap="round"
        />
        <path
          d={describeArc(cx, cy, radius, minA, maxA)}
          fill="none"
          stroke="#1E293B"
          strokeWidth={isBig ? '16' : '9.5'}
          strokeLinecap="round"
          opacity="0.32"
        />

        {/* Dim Multi-Zone Background Segments */}
        {zones.map((z, idx) => {
          const a0 = minA + z.from * (maxA - minA);
          const a1 = minA + z.to * (maxA - minA);
          const d = describeArc(cx, cy, radius, a0 + 1.2, a1 - 1.2);
          return d ? (
            <path
              key={`qz_bg_${idx}`}
              d={d}
              fill="none"
              stroke={z.color}
              strokeWidth={isBig ? '14' : '8.5'}
              opacity="0.18"
            />
          ) : null;
        })}

        {/* Active Illuminated Plasma Zone Arcs */}
        {zones.map((z, idx) => {
          const a0 = minA + z.from * (maxA - minA);
          const a1 = minA + z.to * (maxA - minA);
          const endA = Math.min(a1 - 1.1, needleDeg);
          if (endA <= a0 + 1.1) return null;
          const d = describeArc(cx, cy, radius, a0 + 1.1, endA);
          return d ? (
            <path
              key={`qz_act_${idx}`}
              d={d}
              fill="none"
              stroke={z.color}
              strokeWidth={isBig ? '14.5' : '9'}
              filter={`url(#qGlow_${uid})`}
              opacity="0.98"
            />
          ) : null;
        })}

        {/* Inner Specular Rim Line */}
        <path
          d={describeArc(cx, cy, radius - (isBig ? 11 : 7), minA, maxA)}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="0.8"
          opacity="0.3"
        />

        {/* Laser Precision Micro Ticks */}
        {Array.from({ length: tickCount + 1 }, (_, idx) => {
          const t = idx / tickCount;
          const a = minA + t * (maxA - minA);
          const isLit = t <= clamped + 0.015;
          const p1 = polarToCartesian(cx, cy, radius - (isBig ? 21 : 13), a);
          const p2 = polarToCartesian(cx, cy, radius - (isBig ? 13 : 8), a);
          const zCol = resolveActiveZoneColor(t, zones);
          return (
            <line
              key={`qt_${idx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={isLit ? zCol : '#334155'}
              strokeWidth={idx % 4 === 0 ? (isBig ? '2.2' : '1.5') : isBig ? '1.1' : '0.8'}
              opacity={isLit ? '0.95' : '0.5'}
              strokeLinecap="round"
            />
          );
        })}

        {/* Major Scale Numerals */}
        {majorLabels.map((lbl, idx) => {
          const t = idx / (majorLabels.length - 1);
          const a = minA + t * (maxA - minA);
          const pos = polarToCartesian(cx, cy, radius - (isBig ? 35 : 21), a);
          const passed = t <= clamped + 0.03;
          return (
            <text
              key={`ql_${lbl}_${idx}`}
              x={pos.x}
              y={pos.y + (isBig ? 4 : 2.5)}
              textAnchor="middle"
              fontSize={isBig ? '12.5' : '7.5'}
              fontWeight="800"
              fontFamily="var(--font-mono, monospace)"
              fill={passed ? '#F8FAFC' : '#64748B'}
            >
              {lbl}
            </text>
          );
        })}

        {/* Glowing Tip Beacon on Arc */}
        {(() => {
          const tip = polarToCartesian(cx, cy, radius, needleDeg);
          return (
            <circle
              cx={tip.x}
              cy={tip.y}
              r={isBig ? '5.5' : '3.6'}
              fill="#FFFFFF"
              stroke={activeColor}
              strokeWidth={isBig ? '2.5' : '1.8'}
              filter={`url(#qGlow_${uid})`}
            />
          );
        })()}

        {/* Convex Sapphire Top Glass Reflection */}
        <path
          d={describeArc(cx, cy, radius - (isBig ? 3 : 2), minA + 14, -12)}
          fill="none"
          stroke={`url(#qGlass_${uid})`}
          strokeWidth={isBig ? '22' : '13'}
          strokeLinecap="round"
          pointerEvents="none"
        />

        {/* 3D Laser-Tapered Needle with Physical Drop Shadow & Counterweight */}
        <g
          filter={`url(#qShadow_${uid})`}
          style={{
            transform: `rotate(${needleDeg.toFixed(1)}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <polygon
            points={`${cx - (isBig ? 4.8 : 3)},${cy + (isBig ? 12 : 7)} ${cx + (isBig ? 4.8 : 3)},${cy + (isBig ? 12 : 7)} ${cx + (isBig ? 1.1 : 0.7)},${cy - radius + (isBig ? 14 : 9)} ${cx - (isBig ? 1.1 : 0.7)},${cy - radius + (isBig ? 14 : 9)}`}
            fill={`url(#qNeedle_${uid})`}
          />
          <line
            x1={cx}
            y1={cy + (isBig ? 6 : 4)}
            x2={cx}
            y2={cy - radius + (isBig ? 16 : 10)}
            stroke="#FFFFFF"
            strokeWidth={isBig ? '1.3' : '0.9'}
            opacity="0.9"
          />
        </g>

        {/* Multi-Ring 3D Turbine Center Cap */}
        <circle
          cx={cx}
          cy={cy}
          r={isBig ? '14' : '8.5'}
          fill="#030712"
          stroke="#334155"
          strokeWidth={isBig ? '2' : '1.4'}
          filter={`url(#qShadow_${uid})`}
        />
        <circle
          cx={cx}
          cy={cy}
          r={isBig ? '9' : '5.4'}
          fill="#0B1324"
          stroke={activeColor}
          strokeWidth={isBig ? '2.8' : '2'}
          filter={`url(#qGlow_${uid})`}
        />
        <circle cx={cx} cy={cy} r={isBig ? '3.2' : '2'} fill="#FFFFFF" />

        {/* Holographic Digital Readout */}
        <rect
          x={cx - (isBig ? 62 : 42)}
          y={cy + (isBig ? 15 : 10)}
          width={isBig ? '124' : '84'}
          height={isBig ? '28' : '19'}
          rx={isBig ? '8' : '5.5'}
          fill="#030814"
          stroke={activeColor}
          strokeOpacity="0.55"
          strokeWidth="1.1"
        />
        <text
          x={cx}
          y={cy + (isBig ? 34 : 23.5)}
          textAnchor="middle"
          fontSize={isBig ? '20' : '13'}
          fontWeight="900"
          fill="#F8FAFC"
          fontFamily="var(--font-mono, monospace)"
        >
          {valueText}
        </text>
        {isBig && zoneText && (
          <text
            x={cx}
            y={cy + 52}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            letterSpacing="0.08em"
            fill={activeColor}
          >
            {zoneText.toUpperCase()}
          </text>
        )}
      </svg>
    );
  }

  // Compact / Micro 3D Chrono-Gauge (Mobile & Compact Cards)
  const isBig = variant === 'big';
  const vw = isBig ? 128 : 120;
  const vh = isBig ? 70 : 66;
  const cx = vw / 2;
  const cy = isBig ? 58 : 54;
  const radius = isBig ? 47 : 43;
  const minA = -92;
  const maxA = 92;
  const needleDeg = minA + clamped * (maxA - minA);

  return (
    <div
      data-micro-gauge="true"
      data-quantum-gauge="dial"
      className="w-full flex flex-col items-center justify-center gap-0.5 leading-none"
    >
      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        className={
          isBig
            ? 'w-full max-w-[144px] h-auto block overflow-visible mx-auto shrink-0'
            : 'w-full max-w-[136px] h-auto block overflow-visible mx-auto shrink-0'
        }
        role={ariaLabel ? 'img' : undefined}
        aria-label={ariaLabel}
      >
        <defs>
          <radialGradient id={`qmWell_${uid}`} cx="50%" cy="78%" r="75%">
            <stop offset="0%" stopColor="#0C1E38" />
            <stop offset="60%" stopColor="#040A15" />
            <stop offset="100%" stopColor="#010308" />
          </radialGradient>
          <linearGradient id={`qmNeedle_${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={activeColor} />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <filter id={`qmGlow_${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer Titanium Rim & Deep Optical Cavity */}
        <path
          d={`${describeArc(cx, cy, radius + 7, minA, maxA)} L ${cx - radius - 7} ${cy} Z`}
          fill={`url(#qmWell_${uid})`}
        />
        <path
          d={describeArc(cx, cy, radius + 7.5, minA, maxA)}
          fill="none"
          stroke={activeColor}
          strokeWidth="1.1"
          strokeDasharray="5 4 1.2 4"
          opacity="0.6"
          className="wl-quantum-orbit-dash"
        />

        {/* Recessed Track */}
        <path
          d={describeArc(cx, cy, radius, minA, maxA)}
          fill="none"
          stroke="#020610"
          strokeWidth="11.5"
          strokeLinecap="round"
        />

        {/* Background Zone Segments */}
        {zones.map((z, idx) => {
          const a0 = minA + z.from * (maxA - minA);
          const a1 = minA + z.to * (maxA - minA);
          const d = describeArc(cx, cy, radius, a0 + 1.4, a1 - 1.4);
          return d ? (
            <path
              key={`mb_${idx}`}
              d={d}
              fill="none"
              stroke={z.color}
              strokeWidth="9.2"
              opacity="0.2"
            />
          ) : null;
        })}

        {/* Illuminated Plasma Zone Segments */}
        {zones.map((z, idx) => {
          const a0 = minA + z.from * (maxA - minA);
          const a1 = minA + z.to * (maxA - minA);
          const endA = Math.min(a1 - 1.3, needleDeg);
          if (endA <= a0 + 1.3) return null;
          const d = describeArc(cx, cy, radius, a0 + 1.3, endA);
          return d ? (
            <path
              key={`ma_${idx}`}
              d={d}
              fill="none"
              stroke={z.color}
              strokeWidth="9.5"
              filter={`url(#qmGlow_${uid})`}
            />
          ) : null;
        })}

        {/* Precision Micro Ticks */}
        {Array.from({ length: 17 }, (_, idx) => {
          const t = idx / 16;
          const a = minA + t * (maxA - minA);
          const p1 = polarToCartesian(cx, cy, radius - 11.5, a);
          const p2 = polarToCartesian(cx, cy, radius - 7.2, a);
          const lit = t <= clamped + 0.02;
          return (
            <line
              key={`mt_${idx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={lit ? resolveActiveZoneColor(t, zones) : '#334155'}
              strokeWidth={idx % 4 === 0 ? '1.5' : '0.85'}
              opacity={lit ? '0.95' : '0.45'}
              strokeLinecap="round"
            />
          );
        })}

        {/* Glowing Arc Tip */}
        {(() => {
          const tip = polarToCartesian(cx, cy, radius, needleDeg);
          return (
            <circle
              cx={tip.x}
              cy={tip.y}
              r="2.8"
              fill="#FFFFFF"
              stroke={activeColor}
              strokeWidth="1.4"
              filter={`url(#qmGlow_${uid})`}
            />
          );
        })()}

        {/* 3D Laser Needle */}
        <g
          style={{
            transform: `rotate(${needleDeg.toFixed(1)}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.85))',
          }}
        >
          <polygon
            points={`${cx - 2.6},${cy + 4.5} ${cx + 2.6},${cy + 4.5} ${cx + 0.55},${cy - radius + 8} ${cx - 0.55},${cy - radius + 8}`}
            fill={`url(#qmNeedle_${uid})`}
          />
        </g>

        {/* Turbine Hub */}
        <circle cx={cx} cy={cy} r="6.8" fill="#030712" stroke="#334155" strokeWidth="1.2" />
        <circle
          cx={cx}
          cy={cy}
          r="4.3"
          fill="#0B1324"
          stroke={activeColor}
          strokeWidth="1.9"
          filter={`url(#qmGlow_${uid})`}
        />
        <circle cx={cx} cy={cy} r="1.5" fill="#FFFFFF" />
      </svg>

      <span
        className="font-mono text-[11px] font-black text-white leading-tight whitespace-nowrap px-2 py-0.5 rounded-md bg-[#030917]/90 border"
        style={{
          borderColor: `${activeColor}66`,
          boxShadow: `0 0 12px ${activeColor}33, inset 0 1px 0 rgba(255,255,255,0.14)`,
        }}
      >
        {valueText}
      </span>
      {zoneText && (
        <span
          className="text-[8.5px] font-extrabold tracking-wider uppercase leading-tight whitespace-nowrap pt-0.5"
          style={{ color: activeColor, textShadow: `0 0 8px ${activeColor}88` }}
        >
          {zoneText}
        </span>
      )}
    </div>
  );
}

/**
 * Quantum Plasma Linear Scale Visual (3D Recessed Chamber + Laser Cursor)
 */
export function QuantumLinearScaleVisual({
  ratio,
  valueText,
  zoneText,
  zones,
  ariaLabel,
}: {
  ratio: number;
  valueText: string;
  zoneText?: string;
  zones: GaugeZone[];
  ariaLabel?: string;
}) {
  const clamped = Math.min(1, Math.max(0.03, ratio));
  const activeColor = resolveActiveZoneColor(clamped, zones);
  const pct = Math.round(clamped * 100);

  return (
    <div
      data-gauge-visual="scale"
      data-quantum-gauge="scale"
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      className="w-full flex flex-col items-center justify-center gap-1.5 py-2 px-1"
    >
      <div className="w-full relative pt-1">
        <div
          className="w-full h-3.5 rounded-full overflow-hidden flex bg-[#030712] border border-cyan-500/35 p-[1.5px]"
          style={{
            boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.95), 0 1px 0 rgba(186,230,253,0.16)',
          }}
        >
          {zones.map((z, idx) => (
            <div
              key={idx}
              style={{
                width: `${(z.to - z.from) * 100}%`,
                backgroundColor: z.color,
                opacity: 0.2,
              }}
            />
          ))}
        </div>
        <div
          className="h-2.5 rounded-full absolute top-[5.5px] left-[2px] transition-all duration-400 overflow-hidden"
          style={{
            width: `calc(${pct}% - 4px)`,
            minWidth: '6px',
            background: `linear-gradient(90deg, ${zones[0]?.color ?? activeColor} 0%, ${activeColor} 100%)`,
            boxShadow: `0 0 12px ${activeColor}, inset 0 1px 0 rgba(255,255,255,0.65)`,
          }}
        >
          <span className="block w-8 h-full bg-white/40 blur-[2px] wl-beam-slide" />
        </div>
        <span
          className="w-2 h-5 rounded-full bg-white absolute top-[0.5px] -translate-x-1/2 transition-all duration-400"
          style={{
            left: `${pct}%`,
            border: `1.5px solid ${activeColor}`,
            boxShadow: `0 0 10px ${activeColor}, 0 2px 4px rgba(0,0,0,0.9)`,
          }}
        />
      </div>

      <div className="w-full flex justify-between px-0.5">
        {[0, 25, 50, 75, 100].map((t) => (
          <span
            key={t}
            className="w-[1.5px] h-1.5 rounded-full"
            style={{
              backgroundColor: t <= pct ? activeColor : '#334155',
              boxShadow: t <= pct ? `0 0 5px ${activeColor}` : undefined,
            }}
          />
        ))}
      </div>

      <span
        className="font-mono text-[10.5px] font-black text-white leading-tight whitespace-nowrap px-2 py-0.5 rounded bg-[#030917] border"
        style={{ borderColor: `${activeColor}66`, boxShadow: `0 0 10px ${activeColor}2E` }}
      >
        {valueText}
      </span>
      {zoneText && (
        <span
          className="text-[8.5px] font-extrabold uppercase tracking-wider leading-tight whitespace-nowrap"
          style={{ color: activeColor }}
        >
          {zoneText}
        </span>
      )}
    </div>
  );
}

/**
 * Quantum Equalizer Pillars Visual (3D Crystal Energy Columns with Peak Caps)
 */
export function QuantumVolumePillarsVisual({
  ratio,
  valueText,
  zoneText,
  zones,
  ariaLabel,
}: {
  ratio: number;
  valueText: string;
  zoneText?: string;
  zones: GaugeZone[];
  ariaLabel?: string;
}) {
  const clamped = Math.min(1, Math.max(0.04, ratio));
  const activeColor = resolveActiveZoneColor(clamped, zones);
  const barCount = 10;
  const activeBars = Math.max(1, Math.round(clamped * barCount));

  return (
    <div
      data-gauge-visual="volume"
      data-quantum-gauge="volume"
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      className="w-full flex flex-col items-center justify-center gap-1 py-1.5 px-1"
    >
      <div
        className="w-full h-[46px] flex items-end justify-between gap-1 px-1.5 py-1 rounded-lg bg-[#030815] border border-cyan-500/25"
        style={{ boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.95)' }}
      >
        {Array.from({ length: barCount }, (_, idx) => {
          const t = (idx + 1) / barCount;
          const barColor = resolveActiveZoneColor(t - 0.05, zones);
          const isLit = idx < activeBars;
          const isPeak = idx === activeBars - 1;
          const heightPct = 24 + idx * 8.4;
          return (
            <span
              key={idx}
              className="flex-1 rounded-t-[3px] relative transition-all duration-300"
              style={{
                height: `${heightPct}%`,
                background: isLit
                  ? `linear-gradient(180deg, #FFFFFF 0%, ${barColor} 35%, ${barColor}99 100%)`
                  : 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                opacity: isLit ? 1 : 0.32,
                boxShadow: isLit
                  ? `0 0 ${isPeak ? '10px' : '6px'} ${barColor}AA, inset 0 1px 0 rgba(255,255,255,0.8)`
                  : 'inset 0 1px 2px rgba(0,0,0,0.8)',
              }}
            />
          );
        })}
      </div>

      <span
        className="font-mono text-[10.5px] font-black text-white leading-tight whitespace-nowrap px-2 py-0.5 rounded bg-[#030917] border"
        style={{ borderColor: `${activeColor}66`, boxShadow: `0 0 10px ${activeColor}2E` }}
      >
        {valueText}
      </span>
      {zoneText && (
        <span
          className="text-[8.5px] font-extrabold uppercase tracking-wider leading-tight whitespace-nowrap"
          style={{ color: activeColor }}
        >
          {zoneText}
        </span>
      )}
    </div>
  );
}

export function QuantumAdaptiveTelemetryVisual({
  mode,
  variant,
  ratio,
  valueText,
  zoneText,
  zones,
  wideSemicircle = false,
  ariaLabel,
}: {
  mode: GaugeDisplayMode;
  variant: 'big' | 'mini';
  ratio: number;
  valueText: string;
  zoneText?: string;
  zones: GaugeZone[];
  wideSemicircle?: boolean;
  ariaLabel?: string;
}) {
  if (mode === 'scale') {
    return (
      <QuantumLinearScaleVisual
        ratio={ratio}
        valueText={valueText}
        zoneText={variant === 'big' ? zoneText : undefined}
        zones={zones}
        ariaLabel={ariaLabel}
      />
    );
  }
  if (mode === 'volume') {
    return (
      <QuantumVolumePillarsVisual
        ratio={ratio}
        valueText={valueText}
        zoneText={variant === 'big' ? zoneText : undefined}
        zones={zones}
        ariaLabel={ariaLabel}
      />
    );
  }
  return (
    <QuantumChronoSpeedometerSvg
      ratio={ratio}
      valueText={valueText}
      zoneText={variant === 'big' ? zoneText : undefined}
      zones={zones}
      variant={variant}
      wideSemicircle={wideSemicircle}
      ariaLabel={ariaLabel}
    />
  );
}
