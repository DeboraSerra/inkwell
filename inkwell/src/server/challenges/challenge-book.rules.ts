import { DatePrecision } from "@/generated/prisma/enums";
import { catalogTopics, readerTopics, shownTopics } from "@/server/library/book-topics.rules";
import type { ChallengeBook, ChallengeBookRow, ChallengeReadDates } from "@/types/challenges.type";

// What the challenges need to know of a library book. Pure functions with no I/O.

const DAY_MS = 86_400_000;

// Only between dates known to the day: a month or a year would be guessing.
const daysBetween = (from: Date | null, fromPrecision: DatePrecision, to: Date | null) =>
  from && to && fromPrecision === DatePrecision.DAY ? Math.floor((to.getTime() - from.getTime()) / DAY_MS) : null;

// With the genre, trope and tags the reader sees: their own once edited.
function details(row: ChallengeBookRow) {
  const { book } = row;
  return {
    title: book.title,
    ...shownTopics(readerTopics(row), catalogTopics(book)),
    length: book.lengthCategory,
    formats: row.formats,
    authors: (row.authors.length ? row.authors : book.authors).length,
  };
}

// A book waiting in the TBR.
export const waitingBook = (row: ChallengeBookRow, now: Date): ChallengeBook => ({
  ...details(row),
  daysOwned: daysBetween(row.acquiredAt, row.acquiredAtPrecision, now),
  isReread: row.readThroughs.length > 0,
  read: null,
});

// A finished read of a book. An earlier one with no date still makes this a reread.
export function readBook(row: ChallengeBookRow, { id, startedAt, startedAtPrecision, endedAt, endedAtPrecision }: ChallengeReadDates & { id: string }): ChallengeBook {
  const end = endedAtPrecision === DatePrecision.DAY ? endedAt : null;
  const start = startedAtPrecision === DatePrecision.DAY ? startedAt : null;
  const days = daysBetween(startedAt, startedAtPrecision, end);
  return {
    ...details(row),
    daysOwned: daysBetween(row.acquiredAt, row.acquiredAtPrecision, start ?? end),
    isReread: row.readThroughs.some((other) => other.id !== id && (!other.endedAt || (endedAt !== null && other.endedAt < endedAt))),
    // The first day counts too.
    read: { days: days === null ? null : days + 1 },
  };
}
