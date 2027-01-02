"use client";

import { BookCover } from "@/components/common/BookCover";
import { BookList } from "@/components/common/BookList";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { useToday } from "@/hooks/useToday";
import { counted } from "@/lib/goals-text";
import { MONTHS } from "@/lib/month-names";
import type { FinishedMonth } from "@/types/stats.type";
import { cn } from "cn";
import type { CSSProperties } from "react";

// Percentages of the room over the shelf, uneven as books' are.
const HEIGHTS = [100, 94, 98, 91, 96, 93, 99];

// A wooden board on the page, seen a little from above: its top, narrower at the back, then
// its front, with a shadow under it. One gradient to an element: with more, the page's image
// (lib/page-image.ts) loses some.
const Board = () => (
  <span aria-hidden className='flex flex-col'>
    <span className='h-1.5 bg-linear-to-b from-merino-700 to-merino-500 [clip-path:polygon(0.375rem_0,calc(100%-0.375rem)_0,100%_100%,0_100%)] @4xl:h-2' />
    <span
      className={cn(
        // Over the top's last pixel, or the paper shows between them.
        "relative -mt-px h-1.75 rounded-b-[2px] @4xl:h-2.25",
        "bg-[repeating-linear-gradient(178deg,var(--color-merino-700)_0_1px,var(--color-merino-800)_2px,var(--color-merino-700)_3px_5px)]",
        "shadow-[inset_0_1px_0_var(--color-merino-500),inset_0_-1px_1px_rgb(48_35_26/0.5),0_4px_4px_-1px_rgb(48_35_26/0.4)]",
      )}
    />
  </span>
);

// The covers of the books finished in each month (F40), standing on a small wooden shelf each,
// which opens their list. They're the same distance apart on every shelf, as on the dashboard
// (F17): side by side, or closer where the fullest month wouldn't fit.
export const MonthCovers = ({ months, undated }: Readonly<{ months: FinishedMonth[]; undated: number }>) => {
  const thisMonth = useToday().slice(0, 7);
  const most = Math.max(2, ...months.map(({ books }) => books.length));
  // The room over a shelf is the container.
  const step = { "--step": `min(100cqh * 2 / 3 + 0.2rem, (100cqw - 100cqh * 2 / 3) / ${most - 1})` } as CSSProperties;
  return (
    <div className='flex h-[calc(27.5rem+var(--page-extra))] flex-col gap-1 @4xl:h-[calc(28rem+var(--page-extra))]'>
      <ol className='grid min-h-0 grow grid-cols-2 grid-rows-6 gap-x-4 gap-y-1.5 @4xl:gap-x-6 @4xl:gap-y-2'>
        {months.map(({ month, books }, index) => {
          const name = MONTHS[index];
          const count = counted(books.length, "book");
          return (
            <li key={month} className='flex min-h-0 min-w-0 flex-col'>
              {/* Down to the middle of the board's top, where they stand. */}
              <div style={step} className='relative z-1 mx-2 -mb-0.75 min-h-0 grow [container-type:size] @4xl:-mb-1'>
                {books.length === 0 ? (
                  <span className='sr-only'>{month > thisMonth ? "Not yet" : "No books"}</span>
                ) : (
                  <Popover>
                    <PopoverTrigger aria-label={`${name}: ${count}`} className='flex h-full max-w-full cursor-pointer items-end rounded-xs focus-ring'>
                      {books.map((book, place) => (
                        <span
                          key={book.readId}
                          style={{ "--height": `${HEIGHTS[(index + place) % HEIGHTS.length]}cqh` } as CSSProperties}
                          className='w-(--step) flex-none last:w-auto'
                        >
                          <BookCover
                            src={book.coverUrl}
                            className='relative h-(--height) w-[calc(var(--height)*2/3)] max-w-none rounded-[1px_2px_2px_1px] shadow-[-1px_0_2px_rgb(48_35_26/0.5),2px_1px_3px_rgb(48_35_26/0.45)]'
                            width={64}
                            height={96}
                          />
                        </span>
                      ))}
                    </PopoverTrigger>
                    <BookList title={`${name}: ${count}`} books={books} />
                  </Popover>
                )}
              </div>
              <Board />
              <p className={cn("flex justify-between px-0.5 pt-0.5 text-base leading-5 @4xl:text-lg @4xl:leading-5", month > thisMonth && "text-muted-foreground")}>
                {name}
                {books.length > 0 && <span aria-hidden>{books.length}</span>}
              </p>
            </li>
          );
        })}
      </ol>
      {undated > 0 && <p className='text-center text-base leading-5'>And {counted(undated, "book")} with no month</p>}
    </div>
  );
};
