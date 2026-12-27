"use client";

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Pie, PieChart } from "recharts";

const SIZE = { width: 160, height: 160 };
const EMPTY = [{ key: "empty", count: 1, fill: "var(--muted)" }];

// The parts of a whole, clockwise from the top; an empty ring with none. Hidden
// from screen readers and the keyboard: what it shows has to be written beside it.
export function Donut({
  parts,
}: Readonly<{
  parts: { key: string; name: string; color: string; count: number }[];
}>) {
  const config: ChartConfig = Object.fromEntries(
    parts.map(({ key, name, color }) => [key, { label: name, color }]),
  );
  const data = parts.map(({ key, count, color }) => ({
    key,
    count,
    fill: color,
  }));
  return (
    <ChartContainer
      config={config}
      initialDimension={SIZE}
      aria-hidden='true'
      className='absolute inset-0 aspect-square'
    >
      <PieChart accessibilityLayer={false}>
        {parts.length > 0 && (
          <ChartTooltip
            allowEscapeViewBox={{ x: true, y: true }}
            content={
              <ChartTooltipContent
                nameKey='key'
                hideLabel
                className='min-w-24'
              />
            }
          />
        )}
        <Pie
          data={parts.length > 0 ? data : EMPTY}
          dataKey='count'
          nameKey='key'
          innerRadius='78%'
          outerRadius='100%'
          startAngle={90}
          endAngle={-270}
          // A gap, so parts are told apart by more than their color.
          stroke='var(--background)'
          strokeWidth={parts.length > 1 ? 3 : 0}
          rootTabIndex={-1}
          isAnimationActive={false}
        />
      </PieChart>
    </ChartContainer>
  );
}
