/**
 * Generates silky-smooth quadratic Bezier SVG path strings (`d`) for telemetry waves
 * without sharp polygonal zigzag corners.
 */
export function buildSmoothWavePaths(
  values: number[],
  width: number,
  height: number
): { linePath: string; areaPath: string } {
  const safe = values.length > 1 ? values : [1, 1];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = Math.max(1, max - min);

  const pts = safe.map((v, idx) => {
    const x = (idx / Math.max(1, safe.length - 1)) * width;
    const norm = (v - min) / span;
    const y = height - 3 - norm * (height - 6);
    return { x, y };
  });

  if (pts.length < 2) {
    return {
      linePath: `M 0 ${height / 2} L ${width} ${height / 2}`,
      areaPath: `M 0 ${height} L 0 ${height / 2} L ${width} ${height / 2} L ${width} ${height} Z`,
    };
  }

  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const cur = pts[i];
    const next = pts[i + 1];
    const midX = ((cur.x + next.x) / 2).toFixed(1);
    const midY = ((cur.y + next.y) / 2).toFixed(1);
    if (i === pts.length - 2) {
      linePath += ` Q ${cur.x.toFixed(1)} ${cur.y.toFixed(1)} ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
    } else {
      linePath += ` Q ${cur.x.toFixed(1)} ${cur.y.toFixed(1)} ${midX} ${midY}`;
    }
  }

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  return { linePath, areaPath };
}
