import type { AcquiredOrdered } from "@/types/library.type";
// Ordering a shelf by purchase date (8.2i): a book with no acquired date sorts
// by when it was added instead, for ordering only; nothing is stored or shown
// differently. Pure, so it's unit-tested without a database.

const orderDate = (book: AcquiredOrdered) => (book.acquiredAt ?? book.addedAt).getTime();

// Ties go newest added first, as the shelf usually is; the id keeps pages
// stable.
export function sortByAcquired<T extends AcquiredOrdered>(books: readonly T[], direction: "asc" | "desc") {
  return [...books].sort((a, b) => {
    const byDate = orderDate(a) - orderDate(b);
    if (byDate) return direction === "asc" ? byDate : -byDate;
    return b.addedAt.getTime() - a.addedAt.getTime() || a.id.localeCompare(b.id);
  });
}
