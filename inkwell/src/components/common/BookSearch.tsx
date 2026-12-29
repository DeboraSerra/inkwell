"use client";

import { Input } from "@/components/ui/input";
import { matchesBook } from "@/lib/book-search";
import type { ListedBook } from "@/types/books.type";
import { type ReactNode, useState } from "react";
import { BookCover } from "./BookCover";

// A long TBR isn't drawn whole: the search reaches the rest.
const SHOWN = 60;

export const BookLabel = ({ book }: Readonly<{ book: ListedBook }>) => (
  <>
    <BookCover src={book.coverUrl} lazy className='h-12 w-8' width={32} height={48} />
    <span className='flex min-w-0 grow flex-col'>
      <span className='line-clamp-2 font-medium wrap-anywhere'>{book.title}</span>
      {book.authors.length > 0 && (
        <span className='truncate text-xs text-muted-foreground'>{book.authors.join(", ")}</span>
      )}
    </span>
  </>
);

// Books to choose from in a dialog, with a search over them. `children` draws
// each one's row, as a list item.
export function BookSearch<T extends ListedBook>({
  books,
  children,
}: Readonly<{ books: T[]; children: (book: T) => ReactNode }>) {
  const [query, setQuery] = useState("");
  const found = books.filter((book) => matchesBook(book, query));
  return (
    <>
      <Input
        type='search'
        aria-label='Search by title or author'
        placeholder='Search by title or author'
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Enter would submit the form this can be in.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      />
      {found.length > 0 ? (
        // Contained, each row holds its checkbox's hidden input, which is fixed to the
        // top of the dialog otherwise: ticking focuses it, and scrolls there.
        <ul aria-label='Books' className='flex flex-col *:contain-layout'>
          {found.slice(0, SHOWN).map(children)}
        </ul>
      ) : (
        <p className='py-4 text-muted-foreground'>No books match your search.</p>
      )}
      {found.length > SHOWN && (
        <p className='text-xs text-muted-foreground'>
          Showing {SHOWN} of {found.length}. Search to find the others.
        </p>
      )}
    </>
  );
}
