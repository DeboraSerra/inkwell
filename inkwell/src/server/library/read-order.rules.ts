import { DatePrecision } from "@/generated/prisma/enums";
import type { DatedRead, OrderedRead, StoredReadDates } from "@/types/library.type";
// Which read is the latest: the most recent by its dates, not the most
// recently entered, so a 2019 read added today doesn't replace the 2024 one.
// Pure, so it's unit-tested without a database.

const newestFirst = (a: Date | null, b: Date | null) => {
  if (a && b) return b.getTime() - a.getTime();
  if (a) return -1;
  return b ? 1 : 0;
};

const earliestFirst = (a: Date | null, b: Date | null) => (a && b ? a.getTime() - b.getTime() : newestFirst(a, b));

// The open read (no outcome) first, then by end date, then by start date,
// newest first. Reads with no dates go last, newest entered first.
export function compareReads(a: OrderedRead, b: OrderedRead) {
  const open = Number(b.outcome === null) - Number(a.outcome === null);
  return (
    open ||
    newestFirst(a.endedAt, b.endedAt) ||
    newestFirst(a.startedAt, b.startedAt) ||
    b.createdAt.getTime() - a.createdAt.getTime()
  );
}

export const sortReads = <T extends OrderedRead>(reads: readonly T[]) => [...reads].sort(compareReads);

// When a read happened, for a book's timeline: its start, or its end when the
// start isn't known.
const happenedAt = (read: OrderedRead) => read.startedAt ?? read.endedAt;

// A book's reads in time order, newest first, whatever their outcome: unlike
// sortReads, the current read isn't put first just for being open. Reads with
// no dates go last, newest entered first.
export const sortReadsByTime = <T extends OrderedRead>(reads: readonly T[]) =>
  [...reads].sort(
    (a, b) =>
      newestFirst(happenedAt(a), happenedAt(b)) ||
      newestFirst(a.endedAt, b.endedAt) ||
      b.createdAt.getTime() - a.createdAt.getTime(),
  );

// Whether a finished read came after another of the book's finished reads. One with no
// date counts as earlier.
export const isReread = ({ id, endedAt }: DatedRead, finished: readonly DatedRead[]) =>
  finished.some((other) => other.id !== id && (!other.endedAt || (endedAt !== null && other.endedAt < endedAt)));

// When a book was last finished: the end date of its latest read, or null.
export const lastFinishedAt = (reads: readonly OrderedRead[]) => sortReads(reads).at(0)?.endedAt ?? null;

// Orders books by when they were last finished. Books with no finish date go
// last either way, newest added first among themselves, as the shelf usually is.
export function sortByLastFinished<T extends { id: string; addedAt: Date; readThroughs: readonly OrderedRead[] }>(
  books: readonly T[],
  direction: "asc" | "desc",
) {
  const keyed = books.map((book) => ({ book, finished: lastFinishedAt(book.readThroughs) }));
  keyed.sort((a, b) => {
    if (a.finished && b.finished) {
      const byDate = a.finished.getTime() - b.finished.getTime();
      if (byDate) return direction === "asc" ? byDate : -byDate;
    } else if (a.finished || b.finished) {
      return a.finished ? -1 : 1;
    }
    return b.book.addedAt.getTime() - a.book.addedAt.getTime() || a.book.id.localeCompare(b.book.id);
  });
  return keyed.map(({ book }) => book);
}

// The last day a date can be, so one with only a month goes at that month's end.
function lastDay(date: Date | null, precision: DatePrecision) {
  if (!date) return Number.POSITIVE_INFINITY;
  if (precision === DatePrecision.DAY) return date.getTime();
  const [year, month] = [date.getUTCFullYear(), date.getUTCMonth()];
  return precision === DatePrecision.MONTH ? Date.UTC(year, month + 1, 0) : Date.UTC(year, 12, 0);
}

// How much of its date is known, for reads that end on the same day.
const PRECISIONS: DatePrecision[] = [DatePrecision.DAY, DatePrecision.MONTH, DatePrecision.YEAR];

// By the day each read ended, and those with no date last. Those that ended on the same day
// go by the one started first, then those with no start, in the order given.
export const sortByEnd = <T extends StoredReadDates>(reads: readonly T[]): T[] =>
  [...reads].sort((a, b) => {
    const [first, second] = [lastDay(a.endedAt, a.endedAtPrecision), lastDay(b.endedAt, b.endedAtPrecision)];
    if (first !== second) return first < second ? -1 : 1;
    return PRECISIONS.indexOf(a.endedAtPrecision) - PRECISIONS.indexOf(b.endedAtPrecision) || earliestFirst(a.startedAt, b.startedAt);
  });
