"use client";

import { BookCover } from "@/components/common/BookCover";
import { BookList } from "@/components/common/BookList";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import type { FinishedMonth } from "@/types/stats.type";

const label = (month: string, options: Intl.DateTimeFormatOptions) =>
  new Date(month).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

// A month's name and its bar. The whole track opens the month's
// books, since the bar of a single one is small to press.
export function MonthBar({
  month,
  books,
  scale,
}: Readonly<FinishedMonth & { scale: number }>) {
  const name = label(month, { month: "long" });
  const count = `${books.length} ${books.length === 1 ? "book" : "books"}`;
  return (
    <li className='flex h-9 items-center gap-2 text-xs'>
      <span aria-hidden className='w-7 shrink-0 text-muted-foreground'>
        {label(month, { month: "short" })}
      </span>
      {books.length === 0 ? (
        <span className='h-full grow rounded-md bg-muted/50'>
          <span className='sr-only'>{name}: no books</span>
        </span>
      ) : (
        <Popover>
          <PopoverTrigger
            aria-label={`${name}: ${count}`}
            // The focus ring is gold too, so it stands off the bar.
            className='h-full min-w-0 grow cursor-pointer rounded-md bg-muted/50 hover:bg-muted focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
          >
            <span
              className='flex h-full min-w-6.5 items-center justify-end overflow-hidden rounded-md border border-anzac-600 bg-anzac-400 px-0.5'
              style={{ width: `${(books.length / scale) * 100}%` }}
            >
              {books.map((book) => (
                // Each lies over the one before, closer together the fuller the month; the
                // last is whole. The bar is never narrower than it.
                <span
                  key={book.readId}
                  className='max-w-3.5 min-w-0 flex-1 last:max-w-none last:flex-none'
                >
                  <BookCover
                    src={book.coverUrl}
                    lazy
                    className='relative h-7.5 w-5 max-w-none rounded-xs ring-1 ring-background'
                    width={20}
                    height={30}
                  />
                </span>
              ))}
            </span>
          </PopoverTrigger>
          <BookList
            title={`${label(month, { month: "long", year: "numeric" })} - ${count}`}
            books={books}
          />
        </Popover>
      )}
    </li>
  );
}
