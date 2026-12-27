import React from "react";

// A minimal trend indicator for a stat tile — not a standalone chart, so it
// carries no axes/gridlines/tooltip. Single sequential hue (blue), 2px line,
// ~10% opacity area wash, and the current (last) point picked out as the
// one accented mark, per the stat-tile convention: value + optional trend.
const Sparkline = ({ points, width = 104, height = 28 }: { points: number[]; width?: number; height?: number }) => {
  if (points.length < 2) return null;

  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const stepX = width / (points.length - 1);

  const coords = points.map((p, i) => [i * stepX, height - ((p - min) / range) * height] as const);
  const linePath = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;
  const [lastX, lastY] = coords[coords.length - 1];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <path d={areaPath} className="fill-blue-500/10" stroke="none" />
      <path
        d={linePath}
        fill="none"
        className="stroke-blue-500"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={lastX} cy={lastY} r={4} className="fill-blue-500 stroke-customgreys-secondarybg" strokeWidth={2} />
    </svg>
  );
};

export default Sparkline;
