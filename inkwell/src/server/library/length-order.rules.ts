import type { LengthOrdered } from "@/types/library.type";
// Ordering a shelf by length, by pages: the reader's count over the catalog's,
// as the cards show. Pure, so it's unit-tested without a database.

const shownPageCount = (book: LengthOrdered) => book.pageCount ?? book.book.pageCount;

// Books with no page count go last either way, newest added first among
// themselves, as the shelf usually is; the id keeps pages stable on ties.
export function sortByLength<T extends LengthOrdered>(books: readonly T[], direction: "asc" | "desc") {
  const keyed = books.map((book) => ({ book, pages: shownPageCount(book) }));
  keyed.sort((a, b) => {
    if (a.pages !== null && b.pages !== null) {
      const byPages = a.pages - b.pages;
      if (byPages) return direction === "asc" ? byPages : -byPages;
    } else if (a.pages !== null || b.pages !== null) {
      return a.pages === null ? 1 : -1;
    }
    return b.book.addedAt.getTime() - a.book.addedAt.getTime() || a.book.id.localeCompare(b.book.id);
  });
  return keyed.map(({ book }) => book);
}
