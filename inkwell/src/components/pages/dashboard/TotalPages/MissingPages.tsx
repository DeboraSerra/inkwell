"use client";

import { Popover, PopoverTrigger } from "@/components/ui/popover";
import type { ListedBook } from "@/types/stats.type";
import { BookList } from "../BookList";

// How many books aren't in the total, opening the list of them. Each links to its
// page, where its page count can be added.
export const MissingPages = ({ books }: Readonly<{ books: ListedBook[] }>) => (
  <Popover>
    <PopoverTrigger className='min-h-6 cursor-pointer rounded-sm hover:underline underline-offset-4 focus-ring'>
      <small>+{books.length.toLocaleString("en-US")} missing</small>{" "}
      <span className='sr-only'>a page count</span>
    </PopoverTrigger>
    <BookList
      title={`No page count - ${books.length} ${books.length === 1 ? "book" : "books"}`}
      books={books}
    />
  </Popover>
);
