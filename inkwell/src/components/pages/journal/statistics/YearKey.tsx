import type { YearLine } from "@/types/stats.type";
import { cn } from "cn";

const Sample = ({ line, isOwn }: Readonly<{ line?: YearLine; isOwn: boolean }>) => (
  <svg aria-hidden viewBox='0 0 26 6' className='h-1.5 w-6.5 shrink-0'>
    <path d='M0 3H26' stroke={line?.color ?? "var(--border)"} strokeWidth={isOwn ? 3 : 2} strokeDasharray={line?.dash} />
  </svg>
);

const ITEM = "flex h-7 items-center gap-1.5 rounded-sm px-1 text-lg";

// The chart's years, which also turns them on and off. The notebook's own is always on.
export const YearKey = ({
  own,
  years,
  lines,
  isFull,
  onToggle,
}: Readonly<{ own: number; years: number[]; lines: YearLine[]; isFull: boolean; onToggle: (year: number) => void }>) => (
  <ul aria-label='Years on the chart' className='flex flex-wrap justify-center gap-x-2'>
    {years.map((year) => {
      const line = lines.find((one) => one.year === year);
      const content = (
        <>
          <Sample line={line} isOwn={year === own} />
          {year}
        </>
      );
      return (
        <li key={year}>
          {year === own ? (
            <span className={cn(ITEM, "font-bold")}>{content}</span>
          ) : (
            <button
              type='button'
              aria-pressed={!!line}
              disabled={!line && isFull}
              onClick={() => onToggle(year)}
              className={cn(ITEM, "cursor-pointer focus-ring disabled:cursor-default disabled:opacity-60", !line && "text-muted-foreground")}
            >
              {content}
            </button>
          )}
        </li>
      );
    })}
  </ul>
);
