"use client";

import { spreadLabels } from "@/lib/year-lines";
import type { LineEnd, YearLine } from "@/types/stats.type";
import { DefaultZIndexes, usePlotArea, useXAxisScale, useYAxisScale, ZIndexLayer } from "recharts";

const GAP = 15;
const LABEL_X = 10;

// Each line's year, written where the line ends, inside the chart. Those that end in
// December are kept apart, each joined to its line.
export const LineEnds = ({ lines, months }: Readonly<{ lines: YearLine[]; months: readonly string[] }>) => {
  const x = useXAxisScale();
  const y = useYAxisScale();
  const plot = usePlotArea();
  if (!x || !y || !plot) return null;
  const ends = lines.flatMap(({ year, color, counts }): LineEnd[] => {
    const last = counts.findLastIndex((count) => count !== null);
    const [left, top] = [x(months[last]), y(counts[last])];
    return left === undefined || top === undefined ? [] : [{ year, color, x: left, y: top, labelY: top }];
  });
  const right = Math.max(...ends.map((end) => end.x));
  const atEdge = ends.filter((end) => end.x === right);
  const heights = spreadLabels(atEdge.map((end) => end.y), GAP, plot.y + plot.height);
  const labels = ends.map((end) => {
    const labelY = heights[atEdge.indexOf(end)] ?? end.y;
    return (
      <g key={end.year}>
        <path d={`M${end.x + 3} ${end.y}L${end.x + LABEL_X - 2} ${labelY}`} stroke={end.color} />
        <text
          x={end.x + LABEL_X}
          y={labelY}
          dominantBaseline='central'
          className='fill-foreground stroke-background stroke-4 text-sm @4xl:text-base'
          paintOrder='stroke'
        >
          {end.year}
        </text>
      </g>
    );
  });
  return <ZIndexLayer zIndex={DefaultZIndexes.label}>{labels}</ZIndexLayer>;
};
