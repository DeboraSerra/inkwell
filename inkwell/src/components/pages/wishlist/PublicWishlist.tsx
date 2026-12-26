import { BookCover } from "@/components/common/BookCover";
import type { PublicWishlistBook } from "@/types/wishlist.type";
import { ExternalLink } from "lucide-react";
import Link from "next/link";

// A Google Shopping search for the book (`udm=28` opens the Shopping tab),
// so a visitor can find where to buy it.
const searchUrl = ({ title, authors }: PublicWishlistBook) =>
  `https://www.google.com/search?${new URLSearchParams({ q: [title, ...authors].join(" "), udm: "28" })}`;

const BookList = ({
  books,
  labelledBy,
}: Readonly<{ books: PublicWishlistBook[]; labelledBy?: string }>) => (
  <ul aria-labelledby={labelledBy} className='grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-4'>
    {books.map((book) => (
      <li key={book.id} className='flex flex-col items-center text-center gap-2'>
        <BookCover src={book.coverUrl} width={120} height={180} lazy />
        <Link
          href={searchUrl(book)}
          target='_blank'
          rel='noopener noreferrer'
          aria-label={`Search Google for ${book.title} (opens in a new tab)`}
          className='mt-0.5 shrink-0 rounded-sm hover:underline focus-ring flex items-start gap-2 font-medium leading-snug'
        >
          <span className='min-w-0'>{book.title}</span>

          <ExternalLink size={14} className='shrink-0' aria-hidden='true' />
        </Link>
        {book.authors.length > 0 && (
          <p className='text-sm text-muted-foreground'>
            {book.authors.join(", ")}
          </p>
        )}
      </li>
    ))}
  </ul>
);

// The books the reader really wants, then the ones they might (8.3c). With no
// hearted books it's one list, and an empty list is never shown.
const WishlistBooks = ({ books }: Readonly<{ books: PublicWishlistBook[] }>) => {
  const lists = [
    { id: "most-wanted", heading: "Really wants", books: books.filter(({ hearted }) => hearted) },
    { id: "might-want", heading: "Might want", books: books.filter(({ hearted }) => !hearted) },
  ];
  if (lists[0].books.length === 0) return <BookList books={books} />;
  return lists
    .filter((list) => list.books.length > 0)
    .map(({ id, heading, books: listed }) => (
      <section key={id} className='space-y-4'>
        <h2 id={id} className='text-xl font-semibold'>
          {heading}
        </h2>
        <BookList books={listed} labelledBy={id} />
      </section>
    ));
};

// A reader's wishlist as anyone with its link sees it (8.2f): whose it is, and
// each book's cover, title and authors, the most wanted first. `owner` and `books` are null past the
// rate limit.
export const PublicWishlist = ({
  owner,
  books,
}: Readonly<{ owner: string | null; books: PublicWishlistBook[] | null }>) => (
  <main className='mx-auto w-full max-w-7xl space-y-6 px-4 py-10'>
    <h1 className='text-3xl font-semibold'>
      {owner ? `${owner}’s wishlist` : "Wishlist"}
    </h1>
    {books === null && <p>Too many visits right now. Try again in a minute.</p>}
    {books?.length === 0 && (
      <p className='text-muted-foreground'>This wishlist is empty.</p>
    )}
    {books && books.length > 0 && (
      <WishlistBooks books={books} />
    )}
    <p className='text-sm text-muted-foreground'>
      Shared from Inkwell, a reading journal.
    </p>
  </main>
);
