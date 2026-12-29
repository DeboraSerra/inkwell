"use client";

import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { MONTHS } from "@/lib/month-names";
import type { YearLine } from "@/types/stats.type";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { LineEnds } from "./LineEnds";

const NAMES = MONTHS.map((name) => name.slice(0, 3));
const SIZE = { width: 320, height: 280 };
const MARGIN = { top: 10, right: 40, bottom: 0, left: 0 };

// The books finished in each month, a line for each year. Clicking a month shows its
// counts. Hidden from screen readers: MonthTable has the same numbers.
export const MonthChart = ({ own, lines }: Readonly<{ own: number; lines: YearLine[] }>) => {
  const data = NAMES.map((month, index) => ({
    month,
    ...Object.fromEntries(lines.map(({ year, counts }) => [`y${year}`, counts[index]])),
  }));
  const config = Object.fromEntries(lines.map(({ year, color }) => [`y${year}`, { label: String(year), color }]));
  return (
    <ChartContainer config={config} initialDimension={SIZE} aria-hidden='true' className='aspect-auto min-h-0 w-full grow text-sm @4xl:text-base'>
      <LineChart data={data} margin={MARGIN} accessibilityLayer={false}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey='month' tickLine={false} axisLine={false} interval='equidistantPreserveStart' minTickGap={4} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={22} />
        <ChartTooltip trigger='click' content={<ChartTooltipContent className='text-base' />} />
        {lines.map(({ year, color, dash }) => (
          <Line
            key={year}
            dataKey={`y${year}`}
            stroke={color}
            strokeWidth={year === own ? 3 : 2}
            strokeDasharray={dash}
            dot={{ r: year === own ? 3.5 : 2, fill: color, strokeWidth: 0, strokeDasharray: "none" }}
            isAnimationActive={false}
          />
        ))}
        <LineEnds lines={lines} months={NAMES} />
      </LineChart>
    </ChartContainer>
  );
};
