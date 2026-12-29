import { DatePrecision } from "@/generated/prisma/enums";
import { readingDays } from "@/server/journal/progress.rules";
import { daysToRead } from "@/server/library/read-label.rules";
import type { ListedBook, RecordBook, RecordRead, YearRecords } from "@/types/stats.type";
import { authorBreakdown, dayText } from "./stats.rules";

// The year's records (Phase 11i8). Pure functions with no I/O. A read without what a record
// needs isn't in it, and a record nobody has is null.

const DAY_MS = 86_400_000;

// The most by a measure, or null when nothing has one. A tie goes to the first given.
function most<T>(items: readonly T[], measure: (item: T) => number | null) {
  let best: { item: T; amount: number } | null = null;
  for (const item of items) {
    const amount = measure(item);
    if (amount !== null && (best === null || amount > best.amount)) best = { item, amount };
  }
  return best;
}

const daysOf = ({ startedAt, startedAtPrecision, endedAt, endedAtPrecision }: RecordRead) =>
  daysToRead({
    started: startedAt ? { date: startedAt, precision: startedAtPrecision } : undefined,
    ended: endedAt ? { date: endedAt, precision: endedAtPrecision } : undefined,
  });

// The days between getting a book and first starting it. Later reads didn't wait for it, and
// neither did one started before the book was got, such as from a library.
function waitOf({ startedAt, startedAtPrecision, acquiredAt, acquiredAtPrecision, otherReads }: RecordRead) {
  if (!startedAt || !acquiredAt) return null;
  if (startedAtPrecision !== DatePrecision.DAY || acquiredAtPrecision !== DatePrecision.DAY) return null;
  const isFirst = otherReads.every((other) => {
    const date = other.startedAt ?? other.endedAt;
    return date !== null && date > startedAt;
  });
  const days = Math.round((startedAt.getTime() - acquiredAt.getTime()) / DAY_MS);
  return isFirst && days > 0 ? days : null;
}

// The pages read on each day of the year, from the logged progress, with that day's most read
// book. Days with no pages to tell are left out.
function pageDays(books: readonly RecordBook[], year: number) {
  const days = new Map<string, { day: string; pages: number; book: ListedBook; bookPages: number }>();
  for (const { book, pageCount, sessions } of books) {
    if (!pageCount) continue;
    // Not rounded, since a percentage of a long book is many pages.
    for (const { date, percent } of readingDays(sessions, (exact) => exact)) {
      if (percent === null || date.getUTCFullYear() !== year) continue;
      const day = dayText(date);
      const bookPages = (percent * pageCount) / 100;
      const known = days.get(day);
      const top = known && known.bookPages >= bookPages ? known : { book, bookPages };
      days.set(day, { day, pages: (known?.pages ?? 0) + bookPages, book: top.book, bookPages: top.bookPages });
    }
  }
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day));
}

function busiestMonth(reads: readonly RecordRead[]) {
  const months = Array.from({ length: 12 }, () => 0);
  for (const { endedAt, endedAtPrecision } of reads) {
    if (endedAt && endedAtPrecision !== DatePrecision.YEAR) months[endedAt.getUTCMonth()] += 1;
  }
  const books = Math.max(...months);
  return books > 0 ? { month: months.indexOf(books), books } : null;
}

// `reads` are the year's finished ones, the first finished first, and `books` those with
// progress logged in the year.
export function yearRecords(reads: readonly RecordRead[], books: readonly RecordBook[], year: number): YearRecords {
  const fewest = most(reads, (read) => {
    const days = daysOf(read);
    return days === null ? null : -days;
  });
  const longest = most(reads, daysOf);
  const longestBook = most(reads, ({ pageCount }) => pageCount || null);
  const wait = most(reads, waitOf);
  const days = pageDays(books, year);
  const biggest = most(days, ({ pages }) => pages);
  const total = days.reduce((sum, { pages }) => sum + pages, 0);
  // The latest first, as its names are written.
  const author = authorBreakdown(reads.map(({ authors }) => authors).reverse()).authors.at(0);
  return {
    fastest: fewest && { book: fewest.item.book, days: -fewest.amount },
    // One read, or all as long, has no longest.
    longest: fewest && longest && longest.amount > -fewest.amount ? { book: longest.item.book, days: longest.amount } : null,
    longestBook: longestBook && { book: longestBook.item.book, pages: longestBook.amount },
    wait: wait && { book: wait.item.book, days: wait.amount },
    biggestDay: biggest && { book: biggest.item.book, day: biggest.item.day, pages: Math.round(biggest.amount) },
    busiestMonth: busiestMonth(reads),
    author: author ? { name: author.name, books: author.count } : null,
    pagesPerDay: days.length > 0 ? Math.round(total / days.length) : null,
  };
}
