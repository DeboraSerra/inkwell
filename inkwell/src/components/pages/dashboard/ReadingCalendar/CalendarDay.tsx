"use client";

import { BookCover } from "@/components/common/BookCover";
import { BookList } from "@/components/common/BookList";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import type { CalendarBook } from "@/types/stats.type";
import { cn } from "cn";

const longDay = (day: string) =>
  new Date(day).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

const summary = (books: CalendarBook[]) => {
  const finished = books.filter((book) => book.finished).length;
  return `${books.length} ${books.length === 1 ? "book" : "books"}${finished ? `, ${finished} finished` : ""}`;
};

// The covers a day has room for; the rest are counted.
const PILE = 3;

const TILE = "absolute inset-0.5 block rounded-lg border text-left text-xs";

const DayNumber = ({ day }: Readonly<{ day: string }>) => (
  <span className='absolute top-0.5 left-1'>{Number(day.slice(8))}</span>
);

// A day of the month before or after, only outlined and only to look at: it's
// read, or heard, in its own month.
export const OutsideDay = ({ day }: Readonly<{ day: string }>) => (
  <div aria-hidden className={cn(TILE, "text-muted-foreground")}>
    <DayNumber day={day} />
  </div>
);

// A day of the month shown, in a muted color. One with books is gold, with their
// covers in a pile, the first book in front on the right, and opens the day's list.
export function CalendarDay({
  day,
  books = [],
  today,
}: Readonly<{ day: string; books?: CalendarBook[]; today: boolean }>) {
  const tile = cn(
    TILE,
    // A ring, since a thicker border would push the covers in.
    today && "border-foreground font-bold ring-1 ring-foreground",
  );
  const number = <DayNumber day={day} />;
  if (!books.length)
    return (
      <div
        className={cn(
          tile,
          "bg-muted/40 border-muted/40 text-muted-foreground",
        )}
      >
        {number}
      </div>
    );
  const pile = books.slice(0, PILE).reverse();
  return (
    <Popover>
      <PopoverTrigger
        // The focus ring is gold too, so it stands off the tile.
        className={cn(
          tile,
          "cursor-pointer bg-anzac-400 text-accent-foreground focus-ring focus-visible:z-10 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          !today && "border-anzac-600",
        )}
      >
        {/* Not an aria-label, which would have to include the titles on the covers. */}
        <span className='sr-only'>{`${longDay(day)}: ${summary(books)}`}</span>
        <span aria-hidden>{number}</span>
        {/* Under the date on a phone, where they don't fit side by side. */}
        {books.length > PILE && (
          <span aria-hidden className='absolute top-4 right-1 @md:top-0.5'>
            +{books.length - PILE}
          </span>
        )}
        <span
          aria-hidden
          className='absolute right-0.5 bottom-0.5 flex @md:right-1 @md:bottom-1'
        >
          {pile.map((book) => (
            <BookCover
              key={book.id}
              src={book.coverUrl}
              title={book.title}
              lazy
              // Positioned like the placeholder, which would otherwise be drawn
              // over the real covers whatever their order.
              className='relative h-7.5 w-5 ring-1 ring-background not-first:-ml-4.25 @md:h-13.5 @md:w-9 @md:not-first:-ml-7 @xl:h-18 @xl:w-12 @xl:not-first:-ml-10'
              width={48}
              height={72}
            />
          ))}
        </span>
      </PopoverTrigger>
      <BookList title={longDay(day)} books={books} />
    </Popover>
  );
}
