import { isReread } from "@/server/library/read-order.rules";
import type { MonthFavorite, MonthPick } from "@/types/favorites.type";
import type { DatedRead } from "@/types/library.type";
import type { FinishedMonth } from "@/types/stats.type";

// The books of the month (Phase 11h1). Pure functions with no I/O.

// The months without their rereads, which can't be a book of the month (asked by the
// user). `reads` are all the finished reads of their books.
export function withoutRereads(months: readonly FinishedMonth[], reads: readonly (DatedRead & { userBookId: string })[]): FinishedMonth[] {
  const rereads = new Set(reads.filter((read) => isReread(read, reads.filter(({ userBookId }) => userBookId === read.userBookId))).map(({ id }) => id));
  return months.map(({ month, books }) => ({ month, books: books.filter(({ readId }) => !rereads.has(readId)) }));
}

// A year's months with the book picked for each. A pick whose read no longer ends in that
// month, or is now a reread, doesn't count, so the month asks again. A book finished twice
// on the same date is offered once.
export function monthFavorites(months: readonly FinishedMonth[], picks: readonly MonthPick[]): MonthFavorite[] {
  return months.map(({ books }, index) => {
    const month = index + 1;
    const picked = picks.find((one) => one.month === month);
    return {
      month,
      pick: books.find(({ readId }) => readId === picked?.readId) ?? null,
      books: books.filter(({ id }, place) => books.findIndex((one) => one.id === id) === place),
    };
  });
}
