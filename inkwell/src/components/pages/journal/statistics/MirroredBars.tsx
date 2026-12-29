import type { ComparedBar } from "@/types/stats.type";
import { cn } from "cn";

const Side = ({
  count,
  most,
  color,
  isLeft = false,
}: Readonly<{
  count: number;
  most: number;
  color: string;
  isLeft?: boolean;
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
          "h-4 shrink-0",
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
}: Readonly<{
  title: string;
  years: { before: number; now: number };
  colors: { before: string; now: string };
  rows: ComparedBar[];
}>) => {
  if (rows.length === 0) return null;
  const most = Math.max(...rows.flatMap(({ before, now }) => [before, now]));
  return (
    <>
      <p
        aria-hidden
        className='mt-2 mb-1 border-b text-center text-lg leading-5.5 font-bold'
      >
        {title}
      </p>
      <ul
        aria-label={title}
        className='text-lg leading-5.5'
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
              <Side count={before} most={most} color={colors.before} isLeft />
              <span
                className={cn(
                  "truncate text-center",
                  name.length > 15 && "text-base leading-5.5",
                )}
              >
                {name}
              </span>
              <Side count={now} most={most} color={colors.now} />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
};
