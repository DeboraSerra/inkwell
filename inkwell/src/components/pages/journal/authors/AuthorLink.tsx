"use client";

import { useBooksContext } from "@/hooks/use-books-context";
import { OWNED_SHELF, shelfPath } from "@/server/library/shelf-filters";
import Link from "next/link";

// An author of the last drawer, opening the Owned shelf with only their books (asked by the user).
export const AuthorLink = ({
  name,
  books,
}: Readonly<{ name: string; books: string }>) => {
  const { prepareShelf } = useBooksContext();
  return (
    <Link
      href={shelfPath(OWNED_SHELF.slug)}
      onClick={() =>
        prepareShelf({ shelf: OWNED_SHELF.slug, formats: [], search: name })
      }
      className='flex justify-between gap-3 rounded-md p-1 hover:bg-muted focus-ring focus-visible:ring-inset'
    >
      <span className='min-w-0 font-medium wrap-anywhere'>{name}</span>{" "}
      <span className='shrink-0 text-muted-foreground'>{books}</span>
    </Link>
  );
};
