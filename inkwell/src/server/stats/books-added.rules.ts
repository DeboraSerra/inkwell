import { BookFormat } from "@/generated/prisma/enums";
import type { AddedYear, OwnedBook } from "@/types/stats.type";

// The books a reader got each year (Phase 11i3). Pure functions with no I/O.

// How many years are compared, as asked by the user.
const MOST_YEARS = 5;

// When the reader got it, or when it entered Inkwell if that isn't known.
const addedYear = ({ acquiredAt, addedAt }: OwnedBook) => (acquiredAt ?? addedAt).getUTCFullYear();

// The latest first: a notebook's own year, with or without books, and the latest before it
// that have some. A book in several formats counts in each, and once in the total.
export function booksAdded(books: readonly OwnedBook[], own: number): AddedYear[] {
  const owned = books.filter(({ formats }) => formats.length > 0);
  const before = [...new Set(owned.map(addedYear))].filter((year) => year < own).sort((a, b) => b - a);
  return [own, ...before].slice(0, MOST_YEARS).map((year) => {
    const got = owned.filter((book) => addedYear(book) === year);
    const inFormat = (format: BookFormat) => got.filter(({ formats }) => formats.includes(format)).length;
    return {
      year,
      total: got.length,
      formats: {
        [BookFormat.EBOOK]: inFormat(BookFormat.EBOOK),
        [BookFormat.PHYSICAL]: inFormat(BookFormat.PHYSICAL),
        [BookFormat.AUDIO]: inFormat(BookFormat.AUDIO),
      },
    };
  });
}
