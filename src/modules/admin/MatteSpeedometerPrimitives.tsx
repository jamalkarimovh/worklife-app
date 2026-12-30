import { BarChart3, Gauge, SlidersHorizontal } from 'lucide-react';
import { storageGet, storageSet } from '../../core/storage.ts';
import { QuantumAdaptiveTelemetryVisual } from './QuantumSpeedometerPrimitives.tsx';

export type GaugeDisplayMode = 'dial' | 'scale' | 'volume';
export const ADMIN_GAUGE_MODES_KEY = 'worklife_admin_gauge_modes_v1';

const VALID_GAUGE_MODES = new Set<GaugeDisplayMode>(['dial', 'scale', 'volume']);

export function loadGaugeDisplayModes(): Record<string, GaugeDisplayMode> {
  const raw = storageGet<Record<string, unknown> | null>(ADMIN_GAUGE_MODES_KEY, null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean: Record<string, GaugeDisplayMode> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' && VALID_GAUGE_MODES.has(v as GaugeDisplayMode)) {
      clean[k] = v as GaugeDisplayMode;
    }
  }
  return clean;
}

export function saveGaugeDisplayMode(
  gaugeId: string,
  mode: GaugeDisplayMode
): Record<string, GaugeDisplayMode> {
  const next = { ...loadGaugeDisplayModes(), [gaugeId]: mode };
  storageSet(ADMIN_GAUGE_MODES_KEY, next);
  return next;
}

export type MetricDetailId =
  | 'speed'
  | 'latency'
  | 'ops'
  | 'up'
  | 'down'
  | 'ping'
  | 'cpu'
  | 'ram'
  | 'db'
  | 'ws'
  | 'api'
  | 'network';

export interface GaugeZone {
  from: number;
  to: number;
  color: string;
}

/**
 * Speed / performance / throughput zones strictly advancing left -> right:
 * Red (Minimum) -> Yellow (Medium) -> Blue (Good) -> Green (Maximum optimal).
 */
export const SPEED_ZONES: GaugeZone[] = [
  { from: 0.0, to: 0.25, color: '#EF4444' },
  { from: 0.25, to: 0.52, color: '#FACC15' },
  { from: 0.52, to: 0.78, color: '#38BDF8' },
  { from: 0.78, to: 1.0, color: '#10B981' },
];

/**
 * Load / latency zones strictly advancing left -> right as numeric value grows:
 * Green (Ideal low) -> Blue (Normal) -> Yellow (Elevated) -> Red (Critical high).
 */
export const LOAD_ZONES: GaugeZone[] = [
  { from: 0.0, to: 0.30, color: '#10B981' },
  { from: 0.30, to: 0.58, color: '#38BDF8' },
  { from: 0.58, to: 0.80, color: '#FACC15' },
  { from: 0.80, to: 1.0, color: '#EF4444' },
];

const MIN_ANGLE = -126;
const MAX_ANGLE = 126;

export function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  if (Math.abs(endAngle - startAngle) < 0.5) return '';
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function resolveActiveZoneColor(ratio: number, zones: GaugeZone[]): string {
  const clamped = Math.min(1, Math.max(0, ratio));
  const match = zones.find((z) => clamped >= z.from && clamped <= z.to);
  return match?.color ?? zones[zones.length - 1].color;
}

function MultiZoneMatteArcs({
  cx,
  cy,
  r,
  strokeWidth,
  needleDeg,
  zones,
  minAngle = MIN_ANGLE,
  maxAngle = MAX_ANGLE,
}: {
  cx: number;
  cy: number;
  r: number;
  strokeWidth: number;
  needleDeg: number;
  zones: GaugeZone[];
  minAngle?: number;
  maxAngle?: number;
}) {
  return (
    <>
      {zones.map((z, idx) => {
        const a0 = minAngle + z.from * (maxAngle - minAngle);
        const a1 = minAngle + z.to * (maxAngle - minAngle);
        const bgPath = describeArc(cx, cy, r, a0 + 1.5, a1 - 1.5);
        return bgPath ? (
          <path
            key={`bg_${idx}`}
            d={bgPath}
            fill="none"
            stroke={z.color}
            strokeWidth={strokeWidth}
            strokeLinecap="butt"
            opacity="0.25"
          />
        ) : null;
      })}
      {zones.map((z, idx) => {
        const a0 = minAngle + z.from * (maxAngle - minAngle);
        const a1 = minAngle + z.to * (maxAngle - minAngle);
        const clampedEnd = Math.min(a1 - 1.5, needleDeg);
        if (clampedEnd <= a0 + 1.5) return null;
        const activePath = describeArc(cx, cy, r, a0 + 1.5, clampedEnd);
        return activePath ? (
          <path
            key={`act_${idx}`}
            d={activePath}
            fill="none"
            stroke={z.color}
            strokeWidth={strokeWidth}
            strokeLinecap="butt"
            opacity="0.98"
          />
        ) : null;
      })}
    </>
  );
}

export function BigMatteSpeedometerSvg({
  ratio,
  valueText,
  zoneText,
  zones,
  tickLabels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  size = 'compact',
  wideSemicircle = false,
  micro = false,
  ariaLabel,
}: {
  ratio: number;
  valueText: string;
  zoneText: string;
  zones: GaugeZone[];
  tickLabels?: string[];
  size?: 'compact' | 'hero';
  wideSemicircle?: boolean;
  micro?: boolean;
  ariaLabel: string;
}) {
  const clamped = Math.min(1, Math.max(0.02, ratio));
  const activeColor = resolveActiveZoneColor(clamped, zones);
  const count = Math.max(2, tickLabels.length);
  const minorTicks = Array.from({ length: 37 }, (_, idx) => idx);

  if (micro) {
    const minA = -90;
    const maxA = 90;
    const cx = 60;
    const cy = 54;
    const radius = 44;
    const needleDeg = minA + clamped * (maxA - minA);
    return (
      <div
        data-micro-gauge="true"
        className="w-full flex flex-col items-center justify-center gap-0.5 leading-none"
      >
        <svg
          viewBox="0 0 120 62"
          data-wide-semicircle={wideSemicircle ? 'true' : undefined}
          className="w-full max-w-[136px] h-auto block overflow-visible mx-auto shrink-0"
          role="img"
          aria-label={ariaLabel}
        >
          <path
            d={describeArc(cx, cy, radius, minA, maxA)}
            fill="none"
            stroke="#0B1220"
            strokeWidth="12"
          />
          <MultiZoneMatteArcs
            cx={cx}
            cy={cy}
            r={radius}
            strokeWidth={10.5}
            needleDeg={needleDeg}
            zones={zones}
            minAngle={minA}
            maxAngle={maxA}
          />
          <g
            style={{
              transform: `rotate(${needleDeg.toFixed(1)}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <polygon
              points={`${cx - 3},${cy + 3} ${cx + 3},${cy + 3} ${cx},${cy - radius + 12}`}
              fill="#F8FAFC"
            />
          </g>
          <circle cx={cx} cy={cy} r="5.5" fill="#0B1220" stroke={activeColor} strokeWidth="2.5" />
        </svg>
        <span className="font-mono text-[11px] font-black text-white leading-tight whitespace-nowrap">
          {valueText}
        </span>
        <span
          className="text-[8.5px] font-bold leading-tight whitespace-nowrap"
          style={{ color: activeColor }}
        >
          {zoneText}
        </span>
      </div>
    );
  }

  if (wideSemicircle) {
    const minA = -90;
    const maxA = 90;
    const cx = 180;
    const cy = 166;
    const radius = 142;
    const needleDeg = minA + clamped * (maxA - minA);
    return (
      <svg
        viewBox="0 0 360 222"
        data-wide-semicircle="true"
        className="w-full max-w-none h-auto block overflow-visible mx-auto"
        role="img"
        aria-label={ariaLabel}
      >
        <path
          d={describeArc(cx, cy, radius + 12, minA, maxA)}
          fill="none"
          stroke="#1E293B"
          strokeWidth="2"
        />
        <path
          d={describeArc(cx, cy, radius, minA, maxA)}
          fill="none"
          stroke="#0B1220"
          strokeWidth="20"
        />
        <MultiZoneMatteArcs
          cx={cx}
          cy={cy}
          r={radius}
          strokeWidth={18}
          needleDeg={needleDeg}
          zones={zones}
          minAngle={minA}
          maxAngle={maxA}
        />

        {minorTicks.map((idx) => {
          const a = minA + (idx / 36) * (maxA - minA);
          const p1 = polarToCartesian(cx, cy, radius - 20, a);
          const p2 = polarToCartesian(cx, cy, radius - 12, a);
          return (
            <line
              key={`wm_${idx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#475569"
              strokeWidth="1.4"
            />
          );
        })}

        {tickLabels.map((lbl, idx) => {
          const t = idx / (count - 1);
          const a = minA + t * (maxA - minA);
          const inner = polarToCartesian(cx, cy, radius - 24, a);
          const outer = polarToCartesian(cx, cy, radius - 10, a);
          const labelPos = polarToCartesian(cx, cy, radius - 38, a);
          const tickColor = resolveActiveZoneColor(t, zones);
          const passed = t <= clamped + 0.03;
          return (
            <g key={`wl_${lbl}_${idx}`}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={tickColor}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <text
                x={labelPos.x}
                y={labelPos.y + 4}
                textAnchor="middle"
                fontSize={count > 6 ? '13.5' : '12'}
                fontWeight="800"
                fill={passed ? '#F8FAFC' : '#64748B'}
              >
                {lbl}
              </text>
            </g>
          );
        })}

        <g
          style={{
            transform: `rotate(${needleDeg.toFixed(1)}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <polygon
            points={`${cx - 4.5},${cy + 6} ${cx + 4.5},${cy + 6} ${cx},${cy - radius + 24}`}
            fill="#F8FAFC"
          />
        </g>
        <circle cx={cx} cy={cy} r="9" fill="#0B1220" stroke={activeColor} strokeWidth="3.5" />

        <text
          x={cx}
          y={cy + 34}
          textAnchor="middle"
          fontSize="24"
          fontWeight="900"
          fill="#F8FAFC"
          fontFamily="monospace"
        >
          {valueText}
        </text>
        <text
          x={cx}
          y={cy + 50}
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fill={activeColor}
        >
          {zoneText}
        </text>
      </svg>
    );
  }

  const cx = 100;
  const cy = 88;
  const radius = 64;
  const needleDeg = MIN_ANGLE + clamped * (MAX_ANGLE - MIN_ANGLE);

  return (
    <svg
      viewBox={size === 'hero' ? '10 6 180 144' : '14 10 172 134'}
      className={
        size === 'hero'
          ? 'w-full max-w-[260px] h-auto block overflow-hidden mx-auto'
          : 'w-full max-w-[184px] h-auto block overflow-hidden mx-auto'
      }
      role="img"
      aria-label={ariaLabel}
    >
      <circle cx={cx} cy={cy} r={radius + 7} fill="none" stroke="#1E293B" strokeWidth="1.2" />
      <path
        d={describeArc(cx, cy, radius, MIN_ANGLE, MAX_ANGLE)}
        fill="none"
        stroke="#0B1220"
        strokeWidth="10"
      />
      <MultiZoneMatteArcs
        cx={cx}
        cy={cy}
        r={radius}
        strokeWidth={8.5}
        needleDeg={needleDeg}
        zones={zones}
      />

      {minorTicks.map((idx) => {
        const a = MIN_ANGLE + (idx / 36) * (MAX_ANGLE - MIN_ANGLE);
        const p1 = polarToCartesian(cx, cy, radius - 10, a);
        const p2 = polarToCartesian(cx, cy, radius - 6, a);
        return (
          <line
            key={`m_${idx}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#475569"
            strokeWidth="0.9"
          />
        );
      })}

      {tickLabels.map((lbl, idx) => {
        const t = idx / (count - 1);
        const a = MIN_ANGLE + t * (MAX_ANGLE - MIN_ANGLE);
        const inner = polarToCartesian(cx, cy, radius - 12, a);
        const outer = polarToCartesian(cx, cy, radius - 4, a);
        const labelPos = polarToCartesian(cx, cy, radius - 20, a);
        const tickColor = resolveActiveZoneColor(t, zones);
        const passed = t <= clamped + 0.03;
        return (
          <g key={`${lbl}_${idx}`}>
            <line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={tickColor}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <text
              x={labelPos.x}
              y={labelPos.y + 3}
              textAnchor="middle"
              fontSize={count > 6 ? '8.4' : '7.6'}
              fontWeight="800"
              fill={passed ? '#F8FAFC' : '#64748B'}
            >
              {lbl}
            </text>
          </g>
        );
      })}

      <g
        style={{
          transform: `rotate(${needleDeg.toFixed(1)}deg)`,
          transformOrigin: `${cx}px ${cy}px`,
          transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <polygon
          points={`${cx - 2.6},${cy + 4} ${cx + 2.6},${cy + 4} ${cx},${cy - radius + 13}`}
          fill="#F8FAFC"
        />
      </g>
      <circle cx={cx} cy={cy} r="5.5" fill="#0B1220" stroke={activeColor} strokeWidth="2.2" />

      <text
        x={cx}
        y={cy + 30}
        textAnchor="middle"
        fontSize={size === 'hero' ? '12.5' : '11.5'}
        fontWeight="900"
        fill="#F8FAFC"
        fontFamily="monospace"
      >
        {valueText}
      </text>
      <text
        x={cx}
        y={cy + 41}
        textAnchor="middle"
        fontSize="7.6"
        fontWeight="700"
        fill={activeColor}
      >
        {zoneText}
      </text>
    </svg>
  );
}

export function MiniMatteSpeedometerSvg({
  ratio,
  valueText,
  zones,
  wideSemicircle = false,
  micro = false,
  ariaLabel,
}: {
  ratio: number;
  valueText: string;
  zones: GaugeZone[];
  wideSemicircle?: boolean;
  micro?: boolean;
  ariaLabel?: string;
}) {
  const clamped = Math.min(1, Math.max(0.04, ratio));
  const activeColor = resolveActiveZoneColor(clamped, zones);
  const ticks = [0, 1, 2, 3, 4];

  if (micro) {
    const minA = -90;
    const maxA = 90;
    const cx = 56;
    const cy = 50;
    const radius = 40;
    const needleDeg = minA + clamped * (maxA - minA);
    return (
      <div
        data-micro-gauge="true"
        className="w-full flex flex-col items-center justify-center gap-0.5 leading-none"
      >
        <svg
          viewBox="0 0 112 58"
          data-wide-semicircle={wideSemicircle ? 'true' : undefined}
          className="w-full max-w-[128px] h-auto block overflow-visible mx-auto shrink-0"
          role={ariaLabel ? 'img' : undefined}
          aria-label={ariaLabel}
        >
          <path
            d={describeArc(cx, cy, radius, minA, maxA)}
            fill="none"
            stroke="#0B1220"
            strokeWidth="12"
          />
          <MultiZoneMatteArcs
            cx={cx}
            cy={cy}
            r={radius}
            strokeWidth={10}
            needleDeg={needleDeg}
            zones={zones}
            minAngle={minA}
            maxAngle={maxA}
          />
          <g
            style={{
              transform: `rotate(${needleDeg.toFixed(1)}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <polygon
              points={`${cx - 2.6},${cy + 3} ${cx + 2.6},${cy + 3} ${cx},${cy - radius + 11}`}
              fill="#F8FAFC"
            />
          </g>
          <circle cx={cx} cy={cy} r="5" fill="#0B1220" stroke={activeColor} strokeWidth="2.2" />
        </svg>
        <span className="font-mono text-[10.5px] font-black text-white leading-tight whitespace-nowrap">
          {valueText}
        </span>
      </div>
    );
  }

  if (wideSemicircle) {
    const minA = -90;
    const maxA = 90;
    const cx = 110;
    const cy = 96;
    const radius = 78;
    const needleDeg = minA + clamped * (maxA - minA);
    return (
      <svg
        viewBox="0 0 220 134"
        data-wide-semicircle="true"
        className="w-full max-w-[280px] h-auto block overflow-visible mx-auto"
        role={ariaLabel ? 'img' : undefined}
        aria-label={ariaLabel}
      >
        <path
          d={describeArc(cx, cy, radius, minA, maxA)}
          fill="none"
          stroke="#0B1220"
          strokeWidth="14"
        />
        <MultiZoneMatteArcs
          cx={cx}
          cy={cy}
          r={radius}
          strokeWidth={12}
          needleDeg={needleDeg}
          zones={zones}
          minAngle={minA}
          maxAngle={maxA}
        />

        {ticks.map((idx) => {
          const a = minA + (idx / 4) * (maxA - minA);
          const p1 = polarToCartesian(cx, cy, radius - 16, a);
          const p2 = polarToCartesian(cx, cy, radius - 8, a);
          return (
            <line
              key={`wmt_${idx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#64748B"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          );
        })}

        <g
          style={{
            transform: `rotate(${needleDeg.toFixed(1)}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <polygon
            points={`${cx - 3},${cy + 4} ${cx + 3},${cy + 4} ${cx},${cy - radius + 16}`}
            fill="#F8FAFC"
          />
        </g>
        <circle cx={cx} cy={cy} r="6" fill="#0B1220" stroke={activeColor} strokeWidth="2.5" />

        <text
          x={cx}
          y={cy + 27}
          textAnchor="middle"
          fontSize="17"
          fontWeight="900"
          fill="#F8FAFC"
          fontFamily="monospace"
        >
          {valueText}
        </text>
      </svg>
    );
  }

  const cx = 56;
  const cy = 48;
  const radius = 32;
  const needleDeg = MIN_ANGLE + clamped * (MAX_ANGLE - MIN_ANGLE);

  return (
    <svg
      viewBox="10 8 92 68"
      className="w-full max-w-[94px] h-auto block overflow-hidden mx-auto"
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
    >
      <MultiZoneMatteArcs
        cx={cx}
        cy={cy}
        r={radius}
        strokeWidth={6}
        needleDeg={needleDeg}
        zones={zones}
      />

      {ticks.map((idx) => {
        const a = MIN_ANGLE + (idx / 4) * (MAX_ANGLE - MIN_ANGLE);
        const p1 = polarToCartesian(cx, cy, radius - 8, a);
        const p2 = polarToCartesian(cx, cy, radius - 3, a);
        return (
          <line
            key={`mt_${idx}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#64748B"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        );
      })}

      <g
        style={{
          transform: `rotate(${needleDeg.toFixed(1)}deg)`,
          transformOrigin: `${cx}px ${cy}px`,
          transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <polygon
          points={`${cx - 1.8},${cy + 3} ${cx + 1.8},${cy + 3} ${cx},${cy - radius + 7}`}
          fill="#F8FAFC"
        />
      </g>
      <circle cx={cx} cy={cy} r="3.6" fill="#0B1220" stroke={activeColor} strokeWidth="1.8" />

      <text
        x={cx}
        y={cy + 20}
        textAnchor="middle"
        fontSize="9.2"
        fontWeight="900"
        fill="#F8FAFC"
        fontFamily="monospace"
      >
        {valueText}
      </text>
    </svg>
  );
}

export function LinearScaleGaugeVisual({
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
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      className="w-full flex flex-col items-center justify-center gap-1.5 py-2.5 px-1"
    >
      <div className="w-full relative">
        <div className="w-full h-3 rounded-full overflow-hidden flex bg-[#0B1220] border border-slate-700/70">
          {zones.map((z, idx) => (
            <div
              key={idx}
              style={{
                width: `${(z.to - z.from) * 100}%`,
                backgroundColor: z.color,
                opacity: 0.28,
              }}
            />
          ))}
        </div>
        <div
          className="h-3 rounded-full absolute top-0 left-0 transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: activeColor,
            boxShadow: `0 0 8px ${activeColor}88`,
          }}
        />
        <span
          className="w-1 h-4.5 rounded-full bg-white absolute -top-0.75 -translate-x-1/2 shadow-md transition-all duration-300"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="w-full flex justify-between px-0.5">
        {[0, 25, 50, 75, 100].map((t) => (
          <span key={t} className="w-px h-1.5 bg-slate-500/80" />
        ))}
      </div>
      <span className="font-mono text-[10.5px] font-black text-white leading-tight whitespace-nowrap">
        {valueText}
      </span>
      {zoneText && (
        <span
          className="text-[8.5px] font-bold leading-tight whitespace-nowrap"
          style={{ color: activeColor }}
        >
          {zoneText}
        </span>
      )}
    </div>
  );
}

export function VolumeBarsGaugeVisual({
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
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      className="w-full flex flex-col items-center justify-center gap-1 py-1.5 px-1"
    >
      <div className="w-full h-[44px] flex items-end justify-between gap-1 px-0.5">
        {Array.from({ length: barCount }, (_, idx) => {
          const t = (idx + 1) / barCount;
          const barColor = resolveActiveZoneColor(t - 0.05, zones);
          const isLit = idx < activeBars;
          const heightPct = 24 + idx * 8.4;
          return (
            <span
              key={idx}
              className="flex-1 rounded-t-sm transition-all duration-300"
              style={{
                height: `${heightPct}%`,
                backgroundColor: isLit ? barColor : '#1E293B',
                opacity: isLit ? 0.98 : 0.4,
                boxShadow: isLit ? `0 0 6px ${barColor}66` : undefined,
              }}
            />
          );
        })}
      </div>
      <span className="font-mono text-[10.5px] font-black text-white leading-tight whitespace-nowrap">
        {valueText}
      </span>
      {zoneText && (
        <span
          className="text-[8.5px] font-bold leading-tight whitespace-nowrap"
          style={{ color: activeColor }}
        >
          {zoneText}
        </span>
      )}
    </div>
  );
}

export function AdaptiveTelemetryVisual({
  mode,
  variant,
  ratio,
  valueText,
  zoneText,
  zones,
  wideSemicircle = false,
  quantumMode = false,
  ariaLabel,
}: {
  mode: GaugeDisplayMode;
  variant: 'big' | 'mini';
  ratio: number;
  valueText: string;
  zoneText?: string;
  zones: GaugeZone[];
  wideSemicircle?: boolean;
  quantumMode?: boolean;
  ariaLabel?: string;
}) {
  if (quantumMode) {
    return (
      <QuantumAdaptiveTelemetryVisual
        mode={mode}
        variant={variant}
        ratio={ratio}
        valueText={valueText}
        zoneText={zoneText}
        zones={zones}
        wideSemicircle={wideSemicircle}
        ariaLabel={ariaLabel}
      />
    );
  }
  if (mode === 'scale') {
    return (
      <LinearScaleGaugeVisual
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
      <VolumeBarsGaugeVisual
        ratio={ratio}
        valueText={valueText}
        zoneText={variant === 'big' ? zoneText : undefined}
        zones={zones}
        ariaLabel={ariaLabel}
      />
    );
  }
  if (variant === 'big') {
    return (
      <BigMatteSpeedometerSvg
        ratio={ratio}
        valueText={valueText}
        zoneText={zoneText ?? ''}
        zones={zones}
        wideSemicircle={wideSemicircle}
        micro
        ariaLabel={ariaLabel ?? valueText}
      />
    );
  }
  return (
    <MiniMatteSpeedometerSvg
      ratio={ratio}
      valueText={valueText}
      zones={zones}
      wideSemicircle={wideSemicircle}
      micro
      ariaLabel={ariaLabel}
    />
  );
}

export function GaugeModeSwitcherStrip({
  gaugeId,
  activeMode,
  quantumMode = false,
  onChange,
}: {
  gaugeId: string;
  activeMode: GaugeDisplayMode;
  quantumMode?: boolean;
  onChange: (mode: GaugeDisplayMode) => void;
}) {
  const options: Array<{
    id: GaugeDisplayMode;
    shortLabel: string;
    label: string;
    icon: typeof Gauge;
  }> = [
    { id: 'dial', shortLabel: 'Qövs', label: 'Spidometr', icon: Gauge },
    { id: 'scale', shortLabel: 'Şkala', label: 'Şkala', icon: SlidersHorizontal },
    { id: 'volume', shortLabel: 'Volume', label: 'Volume', icon: BarChart3 },
  ];
  return (
    <div
      className={`w-full grid grid-cols-3 gap-0.5 pt-1 border-t ${
        quantumMode ? 'border-cyan-500/25' : 'border-slate-800/80'
      }`}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = activeMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            data-testid={`gauge-mode-${gaugeId}-${opt.id}`}
            title={opt.label}
            aria-label={`${opt.label} görünüşü`}
            onClick={() => onChange(opt.id)}
            className={`!min-w-0 !min-h-0 h-5 px-0.5 rounded flex items-center justify-center gap-0.5 text-[7.5px] font-bold transition-all cursor-pointer whitespace-nowrap ${
              quantumMode
                ? active
                  ? 'wl-quantum-mode-pill-active text-cyan-100'
                  : 'wl-quantum-mode-pill text-slate-400 hover:text-cyan-200'
                : active
                  ? 'bg-sky-500/25 border border-sky-400/70 text-sky-200'
                  : 'bg-[#0A1220] border border-slate-700/60 text-slate-400 hover:text-white hover:border-slate-500'
            }`}
          >
            <Icon className="w-2.5 h-2.5 shrink-0" />
            <span className="hidden xl:inline">{opt.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
