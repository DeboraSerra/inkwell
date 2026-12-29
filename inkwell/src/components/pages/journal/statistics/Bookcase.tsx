import { MONTHS } from "@/lib/month-names";
import { perBook } from "@/lib/year-spines";
import type { YearSpine } from "@/types/stats.type";
import { cn } from "cn";
import { FlatShelf } from "./FlatShelf";

const PER_SHELF = 3;
const SHELVES = [0, 1, 2, 3];
// As wide as a line of its writing.
const THINNEST = "0.7rem";
const THICKEST = "2.5rem";

// The months on shelves. Each year is a book, thicker the more books were finished that
// month. `lit` is a year to show alone, or null. Hidden from screen readers: MonthTable has
// the same numbers.
export const Bookcase = ({
  spines,
  lit,
}: Readonly<{ spines: YearSpine[]; lit: number | null }>) => {
  const more = perBook(spines, THINNEST, THICKEST, "var(--most)");
  return (
    <div
      aria-hidden
      className='flex min-h-0 grow flex-col [--most:0.35rem] @4xl:[--most:0.45rem]'
    >
      {SHELVES.map((shelf) => (
        <div key={shelf} className='flex min-h-0 flex-1 flex-col'>
          <div className='grid min-h-0 grow grid-cols-3 gap-x-2 border-b-4 border-(--shelf) px-1 pt-1'>
            {MONTHS.slice(shelf * PER_SHELF, (shelf + 1) * PER_SHELF).map(
              (name, index) => (
                <div key={name} className='flex min-w-0 items-end'>
                  {spines.map(({ year, counts, color, writing, height }) => {
                    const count = counts[shelf * PER_SHELF + index];
                    if (!count) return null;
                    return (
                      <span
                        key={year}
                        data-year={year}
                        style={{
                          width: `calc(${THINNEST} + ${count - 1} * ${more})`,
                          height: `${height}%`,
                          backgroundColor: color,
                          color: writing,
                        }}
                        className={cn(
                          "@container-size flex shrink-0 items-center justify-center rounded-t-xs border-r border-background transition-opacity motion-reduce:transition-none",
                          "bg-[linear-gradient(var(--band),var(--band)),linear-gradient(var(--band),var(--band))] bg-size-[100%_1.5px] bg-position-[0_2px,0_calc(100%-2px)] bg-no-repeat",
                          lit !== null && lit !== year && "opacity-40",
                        )}
                      >
                        <span className='rotate-180 text-[clamp(0.8rem,min(90cqw,24cqh),1.4rem)] leading-none whitespace-nowrap [writing-mode:vertical-rl]'>
                          {count} {count === 1 ? "book" : "books"}
                        </span>
                      </span>
                    );
                  })}
                </div>
              ),
            )}
          </div>
          <div className='grid grid-cols-3 gap-x-2 px-1 text-base leading-5 @4xl:text-lg @4xl:leading-6'>
            {MONTHS.slice(shelf * PER_SHELF, (shelf + 1) * PER_SHELF).map(
              (name) => (
                <span key={name}>{name}</span>
              ),
            )}
          </div>
        </div>
      ))}
      <FlatShelf spines={spines} lit={lit} />
    </div>
  );
};
