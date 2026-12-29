"use client";

import { Popover, PopoverTrigger } from "@/components/ui/popover";
import type { ListedBook } from "@/types/stats.type";
import { BookList } from "./BookList";

// How many books aren't in the total, opening the list of them. Each links to its
// page, where its page count can be added. With `when` ("in March") only the
// number shows, and screen readers are told which it is.
export const MissingPages = ({
  books,
  when,
}: Readonly<{ books: ListedBook[]; when?: string }>) => (
  <Popover>
    <PopoverTrigger className='min-h-6 min-w-6 cursor-pointer text-right whitespace-nowrap rounded-sm hover:underline underline-offset-4 focus-ring'>
      <small>
        +{books.length.toLocaleString("en-US")}{" "}
        <span className={when ? "sr-only" : undefined}>missing</span>
      </small>{" "}
      <span className='sr-only'>a page count{when && ` ${when}`}</span>
    </PopoverTrigger>
    <BookList
      title={`No page count - ${books.length} ${books.length === 1 ? "book" : "books"}`}
      books={books}
    />
  </Popover>
);
