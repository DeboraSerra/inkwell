import { UNDATED } from "@/lib/year-spines";
import type { YearSpine } from "@/types/stats.type";
import { cn } from "cn";

// The books finished in a year with no month known, lying down: a book for each year that
// has some, thicker the more there are. Not on the months' scale, which is for widths.
export const FlatShelf = ({
  spines,
  lit,
}: Readonly<{ spines: YearSpine[]; lit: number | null }>) => {
  const lying = spines.filter(({ undated }) => undated > 0);
  if (lying.length === 0) return null;
  const highest = Math.max(...lying.map(({ undated }) => undated));
  const more = `min(0.22rem, 0.95rem / ${Math.max(1, highest - 1)})`;
  return (
    <div className='shrink-0'>
      <div className='flex items-end gap-1 border-b-4 border-(--shelf) px-1 pt-1.5'>
        {lying.map(({ year, undated, color, writing }) => (
          <span
            key={year}
            data-year={year}
            style={{
              height: `calc(1.05rem + ${undated - 1} * ${more})`,
              backgroundColor: color,
              color: writing,
            }}
            className={cn(
              "@container flex max-w-21 min-w-0 flex-1 items-center justify-center rounded-xs transition-opacity motion-reduce:transition-none",
              "bg-[linear-gradient(var(--band),var(--band)),linear-gradient(var(--band),var(--band))] bg-size-[1.5px_100%] bg-position-[2px_0,calc(100%-2px)_0] bg-no-repeat",
              lit !== null && lit !== year && "opacity-40",
            )}
          >
            <span className='text-[clamp(0.7rem,24cqw,1rem)] leading-none whitespace-nowrap'>
              {undated} {undated === 1 ? "book" : "books"}
            </span>
          </span>
        ))}
      </div>
      <p className='px-1 text-base leading-5 @4xl:text-lg @4xl:leading-6'>
        {UNDATED}
      </p>
    </div>
  );
};
