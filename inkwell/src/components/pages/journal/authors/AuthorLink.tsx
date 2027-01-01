"use client";

import { useBooksContext } from "@/hooks/use-books-context";
import { useIsExample } from "@/hooks/use-is-example";
import { OWNED_SHELF, shelfPath } from "@/server/library/shelf-filters";
import Link from "next/link";

const NameAndBooks = ({ name, books }: Readonly<{ name: string; books: string }>) => (
  <>
    <span className='min-w-0 font-medium wrap-anywhere'>{name}</span>{" "}
    <span className='shrink-0 text-muted-foreground'>{books}</span>
  </>
);

// Opens the Owned shelf with only an author's books (asked by the user).
const ShelfLink = ({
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
      <NameAndBooks name={name} books={books} />
    </Link>
  );
};

// An author of the last drawer. The public home page's has no shelf to go to.
export const AuthorLink = (author: Readonly<{ name: string; books: string }>) =>
  useIsExample() ? (
    <p className='flex justify-between gap-3 p-1'>
      <NameAndBooks {...author} />
    </p>
  ) : (
    <ShelfLink {...author} />
  );
