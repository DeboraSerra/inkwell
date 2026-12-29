import { BookFormat, DatePrecision } from "@/generated/prisma/enums";
import { isReread } from "@/server/library/read-order.rules";
import type { NumberedRead, YearCounts, YearNumbers } from "@/types/stats.type";
import { pageTotal } from "./stats.rules";

// The year in numbers (Phase 11i2). Pure functions with no I/O.

const countReads = (reads: readonly NumberedRead[]): YearCounts => {
  const inFormat = (format: BookFormat) => reads.filter(({ formats }) => formats.includes(format)).length;
  const { pages, missing } = pageTotal(reads);
  return {
    books: reads.length,
    pages,
    rereads: reads.filter((read) => isReread(read, read.finished)).length,
    ebooks: inFormat(BookFormat.EBOOK),
    audiobooks: inFormat(BookFormat.AUDIO),
    physical: inFormat(BookFormat.PHYSICAL),
    missing,
  };
};

// A year's finished reads counted by the month they ended in. Those with only the year
// known are apart, and in the total. A reread counts again in the books and the pages, as on
// the dashboard, and a book in several formats counts in each.
export function yearNumbers(reads: readonly NumberedRead[]): YearNumbers {
  const undated = reads.filter(({ endedAtPrecision }) => endedAtPrecision === DatePrecision.YEAR);
  const dated = reads.filter((read) => !undated.includes(read));
  return {
    months: Array.from({ length: 12 }, (_, month) => countReads(dated.filter(({ endedAt }) => endedAt?.getUTCMonth() === month))),
    undated: undated.length > 0 ? countReads(undated) : null,
    total: countReads(reads),
  };
}
