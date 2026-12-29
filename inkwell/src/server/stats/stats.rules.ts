import { BookFormat, DatePrecision } from "@/generated/prisma/enums";
import { normalizeAuthorName } from "@/server/books/dedupe";
import { currentYear, goalYears } from "@/server/goals/goal.rules";
import type { PartialDate } from "@/types/dates.type";
import type { AuthorBreakdown, CalendarBook, FinishedBook, FinishedMonth, FinishedYear, FormatBreakdown, GenreBreakdown, ListedBook, MonthDates, PageTotal, ReadingStreak } from "@/types/stats.type";

// Pure ordering and bucketing for the dashboard (Phase 9), unit-tested
// without a database.

// "Currently reading": the most recently started first. Books whose current
// read has no start date go after those, newest added first.
export function sortByLatestStart<T extends { id: string; addedAt: Date; startedAt: Date | null }>(books: readonly T[]) {
  return [...books].sort((a, b) => {
    if (a.startedAt && b.startedAt) {
      const byStart = b.startedAt.getTime() - a.startedAt.getTime();
      if (byStart) return byStart;
    } else if (a.startedAt || b.startedAt) {
      return a.startedAt ? -1 : 1;
    }
    return b.addedAt.getTime() - a.addedAt.getTime() || a.id.localeCompare(b.id);
  });
}

const DAY_MS = 86_400_000;

// The years the dashboard can show, newest first: from the first with a
// finished book to the last that can have a goal.
export function yearOptions(first: Date | null, now = new Date()): number[] {
  const last = Math.max(...goalYears(now));
  const earliest = Math.min(first?.getUTCFullYear() ?? last, currentYear(now));
  return Array.from({ length: last - earliest + 1 }, (_, index) => last - index);
}

// The years with a notebook, oldest first: each with a book finished in it (one only
// started doesn't count, as asked by the user), this one, which /journal opens, and the
// next once its goals can be set.
export const journalYears = (finished: readonly Date[], now = new Date()): number[] =>
  [...new Set([...finished.map((date) => date.getUTCFullYear()), ...goalYears(now)])].sort((a, b) => a - b);

// The first year of the streak log's calendar: the first the dashboard shows. On
// 1 January the day before can still be logged, which is also today for a reader
// whose timezone is behind the server's.
export const firstLogYear = (first: Date | null, now = new Date()) =>
  Math.min(...yearOptions(first, now), currentYear(new Date(now.getTime() - DAY_MS)));

// The month the calendar opens on: this one, the last of a past year, or the
// first of the next.
export function openingMonth(year: number, now = new Date()): string {
  const current = currentYear(now);
  if (year === current) return dayText(now).slice(0, 7);
  return year < current ? `${year}-12` : `${year}-01`;
}

// Rounded down, so a goal isn't met before it is. Sums of fractions can fall a
// hair short of a whole number.
export const wholePercent = (percent: number) => Math.floor(percent + 1e-6);

export const dayText = (date: Date) => date.toISOString().slice(0, 10);

const daysBefore = (day: string, count: number) => dayText(new Date(Date.parse(day) - count * DAY_MS));

// The run of days in a row ending on the latest one. `days` are distinct,
// newest first.
export function latestStreak(days: readonly string[]): ReadingStreak {
  const [lastDay = null] = days;
  const gap = days.findIndex((day, index) => lastDay && day !== daysBefore(lastDay, index));
  return { lastDay, length: gap === -1 ? days.length : gap, days: [...days] };
}

// The longest run of days in a row within a year, or 0. One over New Year counts
// in each year by its days there (the user's choice). `days` are distinct,
// newest first.
export function bestStreak(days: readonly string[], year: number): number {
  let best = 0;
  let run = 0;
  let after: string | undefined;
  for (const day of days) {
    if (Number(day.slice(0, 4)) !== year) continue;
    run = after && day === daysBefore(after, 1) ? run + 1 : 1;
    best = Math.max(best, run);
    after = day;
  }
  return best;
}

// The streak as it stands on the reader's day: a day not read yet doesn't end
// it, a whole day missed does.
export const currentStreak = ({ lastDay, length }: ReadingStreak, today: string) =>
  lastDay && lastDay >= daysBefore(today, 1) ? length : 0;

// The seven days up to today, and whether something was read on each.
export const lastSevenDays = ({ days }: ReadingStreak, today: string) =>
  [6, 5, 4, 3, 2, 1, 0].map((count) => {
    const day = daysBefore(today, count);
    return { day, read: days.includes(day) };
  });

const pad = (value: number) => String(value).padStart(2, "0");

export function monthDates(month: string): MonthDates {
  const [year, number] = month.split("-").map(Number);
  // Day 0 of the next month is this one's last.
  return { month, from: new Date(Date.UTC(year, number - 1, 1)), to: new Date(Date.UTC(year, number, 0)) };
}

export const monthBefore = (month: string) => dayText(new Date(monthDates(month).from.getTime() - DAY_MS)).slice(0, 7);

export const monthAfter = (month: string) => dayText(new Date(monthDates(month).to.getTime() + DAY_MS)).slice(0, 7);

// A month's days in weeks from Sunday, the first and last filled up with those of
// the months around it.
export function monthWeeks(month: string): string[][] {
  const { from, to } = monthDates(month);
  const start = from.getTime() - from.getUTCDay() * DAY_MS;
  const weeks = (from.getUTCDay() + to.getUTCDate() + 6 - to.getUTCDay()) / 7;
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_day, index) => dayText(new Date(start + (week * 7 + index) * DAY_MS))),
  );
}

// The books logged as read on each day of a month, those finished on it first.
// A finish on a day that wasn't logged doesn't count (the user's choice).
export function calendarDays(books: readonly (Omit<CalendarBook, "finished"> & { read: Date[]; finished: Date[] })[]) {
  const days = new Map<string, CalendarBook[]>();
  for (const { read, finished, ...book } of books) {
    const finishedOn = new Set(finished.map(dayText));
    for (const day of new Set(read.map(dayText))) {
      days.set(day, [...(days.get(day) ?? []), { ...book, finished: finishedOn.has(day) }]);
    }
  }
  return [...days]
    .map(([day, on]) => ({
      day,
      books: on.sort((a, b) => Number(b.finished) - Number(a.finished) || a.title.localeCompare(b.title)),
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

// A year's twelve months with the books finished in each, kept in their order.
export function finishedByMonth(year: number, reads: readonly { endedAt: Date; book: FinishedBook }[]): FinishedMonth[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${pad(index + 1)}`;
    return { month, books: reads.filter(({ endedAt }) => dayText(endedAt).startsWith(month)).map(({ book }) => book) };
  });
}

// Every year with a finished read, newest first, by the months they ended in.
export function finishedByYear(reads: readonly PartialDate[]): FinishedYear[] {
  const years = new Map<number, FinishedYear>();
  for (const { date, precision } of reads) {
    const year = date.getUTCFullYear();
    const counted = years.get(year) ?? { year, months: Array.from({ length: 12 }, () => 0), undated: 0 };
    if (precision === DatePrecision.YEAR) counted.undated += 1;
    else counted.months[date.getUTCMonth()] += 1;
    years.set(year, counted);
  }
  return [...years.values()].sort((a, b) => b.year - a.year);
}

const FORMAT_ORDER = [BookFormat.EBOOK, BookFormat.AUDIO, BookFormat.PHYSICAL];

// How many finished reads each format has, leaving out those with none. Which
// one was read isn't recorded, so a book with several counts in each.
export function formatBreakdown(reads: readonly (readonly BookFormat[])[]): FormatBreakdown {
  const parts = [
    ...FORMAT_ORDER.map((format) => ({ format, count: reads.filter((formats) => formats.includes(format)).length })),
    { format: null, count: reads.filter((formats) => formats.length === 0).length },
  ];
  return { finished: reads.length, parts: parts.filter(({ count }) => count > 0) };
}

// The genres shown on their own; with "Other", as many as there are chart colors.
const TOP_GENRES = 4;

// How many finished reads each genre has, the most read first and ties by name.
// The rest, and books with no genre, are added up last, under null.
export function genreBreakdown(reads: readonly (string | null)[]): GenreBreakdown {
  const counts = new Map<string, number>();
  for (const genre of reads) if (genre) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  const ranked = [...counts]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre));
  const top = ranked.slice(0, TOP_GENRES);
  const other: (string | null)[] = ranked.slice(TOP_GENRES).map(({ genre }) => genre);
  if (reads.some((genre) => !genre)) other.push(null);
  const count = reads.length - top.reduce((sum, part) => sum + part.count, 0);
  return { finished: reads.length, parts: count > 0 ? [...top, { genre: null, count }] : top, other };
}

const TOP_AUTHORS = 8;
// One read alone doesn't make an author "most read". A reread is a second one.
const MIN_AUTHOR_READS = 2;

// The finished reads of each author with enough, the most read first and ties by name.
// A book with several counts for each. "J.R.R. Tolkien" and "J. R. R. Tolkien"
// are one, written as in the first read given: the latest.
export function authorBreakdown(reads: readonly (readonly string[])[]): AuthorBreakdown {
  const byName = new Map<string, { name: string; count: number }>();
  for (const authors of reads) {
    const names = new Map(authors.map((name) => [normalizeAuthorName(name), name]));
    for (const [key, name] of names) {
      if (key) byName.set(key, { name: byName.get(key)?.name ?? name, count: (byName.get(key)?.count ?? 0) + 1 });
    }
  }
  const sorted = [...byName.values()]
    .filter(({ count }) => count >= MIN_AUTHOR_READS)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { authors: sorted.slice(0, TOP_AUTHORS), more: Math.max(0, sorted.length - TOP_AUTHORS) };
}

// The pages of the finished reads given, a reread's again. A book with no page
// count is listed once as missing, however often it was read, by title.
export function pageTotal(reads: readonly { book: ListedBook; pageCount: number | null }[]): PageTotal {
  const missing = new Map(reads.filter(({ pageCount }) => !pageCount).map(({ book }) => [book.id, book]));
  return {
    finished: reads.length,
    pages: reads.reduce((sum, { pageCount }) => sum + (pageCount ?? 0), 0),
    missing: [...missing.values()].sort((a, b) => a.title.localeCompare(b.title)),
  };
}
