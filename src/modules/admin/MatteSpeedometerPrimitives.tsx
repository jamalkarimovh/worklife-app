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
        className="flex flex-col items-center justify-center gap-0.5 leading-none"
      >
        <svg
          viewBox="0 0 120 62"
          data-wide-semicircle={wideSemicircle ? 'true' : undefined}
          className="w-[52px] h-auto block overflow-visible mx-auto shrink-0"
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
        <span className="font-mono text-[10.5px] font-black text-white leading-tight whitespace-nowrap">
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
        className="flex flex-col items-center justify-center gap-0.5 leading-none"
      >
        <svg
          viewBox="0 0 112 58"
          data-wide-semicircle={wideSemicircle ? 'true' : undefined}
          className="w-[46px] h-auto block overflow-visible mx-auto shrink-0"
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
        <span className="font-mono text-[10px] font-black text-white leading-tight whitespace-nowrap">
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
