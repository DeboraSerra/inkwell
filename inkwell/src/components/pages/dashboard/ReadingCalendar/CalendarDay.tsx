"use client";

import { BookCover } from "@/components/common/BookCover";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import type { CalendarBook } from "@/types/stats.type";
import { cn } from "cn";
import { Check } from "lucide-react";
import Link from "next/link";

const longDay = (day: string) =>
  new Date(day).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

const summary = (books: CalendarBook[]) => {
  const finished = books.filter((book) => book.finished).length;
  return `${books.length} ${books.length === 1 ? "book" : "books"}${finished ? `, ${finished} finished` : ""}`;
};

const FinishedMark = () => (
  <span className='flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-1 ring-background'>
    <Check size={10} strokeWidth={3} aria-hidden />
  </span>
);

// The covers a day has room for; the rest are counted.
const PILE = 3;

// A day of the calendar, outlined. One with books is filled in, with their covers
// in a pile, the first book in front on the right, and opens the day's list.
export function CalendarDay({
  day,
  books = [],
  today,
}: Readonly<{ day: string; books?: CalendarBook[]; today: boolean }>) {
  const tile = cn(
    "relative block h-16 w-full rounded-lg border text-left text-xs @md:h-20",
    // A ring, since a thicker border would push the covers in.
    today && "border-foreground font-bold ring-1 ring-foreground",
  );
  const number = <span className='absolute top-0.5 left-1'>{Number(day.slice(8))}</span>;
  if (!books.length) return <div className={cn(tile, "text-muted-foreground")}>{number}</div>;
  const pile = books.slice(0, PILE).reverse();
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${longDay(day)}: ${summary(books)}`}
        // The focus ring is gold too, so it stands off the tile.
        className={cn(
          tile,
          "cursor-pointer bg-anzac-400 text-accent-foreground focus-ring focus-visible:z-10 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          !today && "border-anzac-600",
        )}
      >
        {number}
        {/* Under the date on a phone, where they don't fit side by side. */}
        {books.length > PILE && (
          <span className='absolute top-4 right-1 @md:top-0.5'>+{books.length - PILE}</span>
        )}
        <span className='absolute right-0.5 bottom-0.5 flex @md:right-1 @md:bottom-1'>
          {pile.map((book) => (
            <BookCover
              key={book.id}
              src={book.coverUrl}
              title={book.title}
              lazy
              // Positioned like the placeholder, which would otherwise be drawn
              // over the real covers whatever their order.
              className='relative h-7.5 w-5 ring-1 ring-background not-first:-ml-4.25 @md:h-13.5 @md:w-9 @md:not-first:-ml-7'
              width={36}
              height={54}
            />
          ))}
        </span>
      </PopoverTrigger>
      <PopoverContent className='max-h-80 w-64 gap-2 overflow-y-auto'>
        <PopoverTitle>{longDay(day)}</PopoverTitle>
        <ul className='flex flex-col gap-1'>
          {books.map((book) => (
            <li key={book.id}>
              <Link
                href={`/books/${book.id}`}
                className='flex items-center gap-2 rounded-md p-1 hover:bg-muted focus-ring focus-visible:ring-inset'
              >
                <BookCover src={book.coverUrl} lazy className='h-12 w-8' width={32} height={48} />
                <span className='flex min-w-0 flex-col gap-0.5'>
                  <span className='line-clamp-2 font-medium wrap-anywhere'>{book.title}</span>
                  {book.finished && (
                    <span className='flex items-center gap-1 text-xs text-muted-foreground'>
                      <FinishedMark /> Finished
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
