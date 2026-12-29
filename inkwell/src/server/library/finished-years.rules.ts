// The Finished shelf's filter by year. Pure, so it's unit-tested without a database.
import type { FinishedDates } from "@/types/library.type";
import type { FinishedYear } from "@/types/shelf.type";

// The years with a finished book, newest first, and "none" at the end when some
// have no finish date. A reread counts in each of its years.
export function finishedYears(books: readonly FinishedDates[]): FinishedYear[] {
  const byBook = books.map(({ readThroughs }) => readThroughs.flatMap(({ endedAt }) => endedAt?.getUTCFullYear() ?? []));
  const years = [...new Set(byBook.flat())].sort((a, b) => b - a);
  return byBook.some((dated) => dated.length === 0) ? [...years, "none"] : years;
}
