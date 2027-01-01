import type { ComparedBar } from "@/types/stats.type";
import { cn } from "cn";

// The heading of a comparison, and how it is with less room. On a bigger page they, the rows
// and the covers take most of what it has more (page-extra), so it's as full as a small one.
export const BARS_TITLE = "mt-[calc(0.5rem+var(--page-extra)/16)] mb-1 border-b text-center text-lg leading-5.5 font-bold";
export const BARS_TITLE_TIGHT = "mb-0.5 text-base leading-4.5 @4xl:mt-[calc(0.75rem+var(--page-extra)/16)]";

const Side = ({
  count,
  most,
  color,
  isLeft = false,
  isTight,
}: Readonly<{
  count: number;
  most: number;
  color: string;
  isLeft?: boolean;
  isTight: boolean;
}>) => (
  <span
    className={cn(
      "flex min-w-0 items-center gap-1 whitespace-nowrap",
      isLeft && "flex-row-reverse",
    )}
  >
    {count > 0 && (
      <span
        style={{
          // Leaves room for the longest count.
          width: `calc((100% - ${String(most).length * 0.5 + 0.5}rem) * ${count / most})`,
          backgroundColor: color,
        }}
        className={cn(
          "shrink-0",
          isTight ? "h-[calc(0.75rem+var(--page-extra)/36)]" : "h-[calc(1rem+var(--page-extra)/36)]",
          isLeft ? "rounded-l-xs" : "rounded-r-xs",
        )}
      />
    )}
    {count > 0 ? (
      count.toLocaleString("en-US")
    ) : (
      <span className='text-muted-foreground'>–</span>
    )}
  </span>
);

// Counts of both years, the one before to the left and the notebook's to the right.
export const MirroredBars = ({
  title,
  years,
  colors,
  rows,
  isTight = false,
}: Readonly<{
  title: string;
  years: { before: number; now: number };
  colors: { before: string; now: string };
  rows: ComparedBar[];
  isTight?: boolean;
}>) => {
  if (rows.length === 0) return null;
  const most = Math.max(...rows.flatMap(({ before, now }) => [before, now]));
  return (
    <>
      <p
        aria-hidden
        className={cn(BARS_TITLE, isTight && BARS_TITLE_TIGHT)}
      >
        {title}
      </p>
      <ul
        aria-label={title}
        className={
          isTight
            ? "text-base leading-[calc(1rem+var(--page-extra)/24)]"
            : "text-lg leading-[calc(1.375rem+var(--page-extra)/24)]"
        }
      >
        {rows.map(({ name, before, now }) => (
          <li key={name}>
            <span className='sr-only'>
              {name}: {before} in {years.before}, {now} in {years.now}
            </span>
            <span
              aria-hidden
              className='grid grid-cols-[1fr_6.75rem_1fr] items-center gap-1 @4xl:grid-cols-[1fr_8.5rem_1fr]'
            >
              <Side count={before} most={most} color={colors.before} isLeft isTight={isTight} />
              <span
                className={cn(
                  "truncate text-center",
                  name.length > 15 && (isTight ? "text-sm leading-[inherit]" : "text-base leading-[inherit]"),
                )}
              >
                {name}
              </span>
              <Side count={now} most={most} color={colors.now} isTight={isTight} />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
};
