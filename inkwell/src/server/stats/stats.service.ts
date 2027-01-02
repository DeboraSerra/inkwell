import type { ReadOutcome } from "@/generated/prisma/enums";
import { daysIn } from "@/server/auth/reader-day.rules";
import { findUserById } from "@/server/auth/user.model";
import { currentYear, goalYear } from "@/server/goals/goal.rules";
import { getYearGoals } from "@/server/goals/goal.service";
import { readingDays } from "@/server/journal/progress.rules";
import { shownGenre } from "@/server/library/book-topics.rules";
import { daysToRead } from "@/server/library/read-label.rules";
import { sortReads } from "@/server/library/read-order.rules";
import { countedFormats } from "@/server/reviews/formats-read.rules";
import { booksAdded } from "./books-added.rules";
import { mosaicBands, mosaicGenres } from "./mosaic.rules";
import * as statsModel from "./stats.model";
import type { AddedYear, AuthorBreakdown, CurrentlyReadingList, FinishedMonth, FinishedYear, FormatBreakdown, GenreBreakdown, MonthDates, Mosaic, PageTotal, ReadingMonth, ReadingStreak, RecentProgress, ThenVsNow, YearNumbers, YearProgress, YearRecords } from "@/types/stats.type";
import { authorBreakdown, bestStreak, calendarDays, dayText, finishedByMonth, finishedByYear, firstLogYear, formatBreakdown, genreBreakdown, journalYears, latestStreak, pageTotal, sortByLatestStart, yearOptions } from "./stats.rules";
import { comparedReads, thenVsNow } from "./then-vs-now.rules";
import { yearNumbers } from "./year-numbers.rules";
import { yearRecords } from "./year-records.rules";

// How many books the dashboard's "Currently reading" shows; "See all" opens the shelf.
const READING_NOW_LIMIT = 6;

// Only the open read's: a finished one's says nothing about this read.
function latestUpdate(read?: { outcome: ReadOutcome | null; sessions: { percent: number; date: Date }[] }) {
  const latest = read?.outcome === null ? read.sessions.at(0) : undefined;
  return { progress: latest?.percent ?? null, lastReadOn: latest ? dayText(latest.date) : null };
}

// The books being read, the most recently started first, with the reader's
// details over the catalog's. Counted on each request, never stored.
export async function listCurrentlyReading(userId: string, limit = READING_NOW_LIMIT): Promise<CurrentlyReadingList> {
  const rows = await statsModel.listReadingBooks(userId);
  const keyed = rows.map((row) => {
    // The current read: the open one, or else the latest by its dates.
    const current = sortReads(row.readThroughs).at(0);
    return { id: row.id, addedAt: row.addedAt, startedAt: current?.startedAt ?? null, current, row };
  });
  const books = sortByLatestStart(keyed)
    .slice(0, limit)
    .map(({ row, current }) => ({
      id: row.id,
      title: row.book.title,
      authors: row.authors.length ? row.authors : row.book.authors,
      coverUrl: row.coverUrl ?? row.book.coverUrl,
      formats: row.formats,
      pageCount: row.pageCount ?? row.book.pageCount,
      audioMinutes: row.audioMinutes,
      trackBy: row.trackBy,
      ...latestUpdate(current),
    }));
  return { books, total: rows.length };
}

// The reader's days in a row, from the days any book was read.
export async function getReadingStreak(userId: string): Promise<ReadingStreak> {
  const days = await statsModel.listReadingDays(userId);
  return latestStreak(days.map(({ date }) => dayText(date)));
}

// The reader's most days in a row in a year.
export async function getBestStreak(userId: string, year: number): Promise<number> {
  const days = await statsModel.listReadingDays(userId);
  return bestStreak(days.map(({ date }) => dayText(date)), year);
}

// The years the dashboard can show, newest first.
export async function getDashboardYears(userId: string, now: Date): Promise<number[]> {
  const first = await statsModel.findFirstFinished(userId);
  return yearOptions(first?.endedAt ?? null, now);
}

// The years that have a notebook.
export async function getJournalYears(userId: string, now: Date): Promise<number[]> {
  const reads = await statsModel.listFinishedDates(userId);
  return journalYears(reads.flatMap(({ endedAt }) => endedAt ?? []), now);
}

// The first year whose days can be changed in the streak log.
export async function getFirstLogYear(userId: string, now: Date): Promise<number> {
  const first = await statsModel.findFirstFinished(userId);
  return firstLogYear(first?.endedAt ?? null, now);
}

// The books finished in a year, and its goals.
export async function getYearProgress(userId: string, year: number): Promise<YearProgress> {
  const { startDate, endDate } = goalYear(year);
  const [finished, goals] = await Promise.all([
    statsModel.countFinishedReads(userId, startDate, endDate),
    getYearGoals(userId, year),
  ]);
  return { year, finished, goals };
}

const DAY_MS = 86_400_000;

// This year's months and the latest days, for the monthly and daily goals. The
// reader's day can be a day behind the server's.
export async function getRecentProgress(userId: string, now: Date): Promise<RecentProgress> {
  const since = new Date(dayText(new Date(now.getTime() - DAY_MS)));
  const [months, sessions] = await Promise.all([
    getFinishedByMonth(userId, currentYear(now)),
    statsModel.listSessionsOfReadsSince(userId, since),
  ]);
  const days = readingDays(sessions).filter(({ date }) => date >= since);
  return {
    months: Object.fromEntries(months.map(({ month, books }) => [month, books.length])),
    days: Object.fromEntries(days.map(({ date, percent }) => [dayText(date), percent ?? 0])),
  };
}

// The books logged as read on each day of a month.
export async function getReadingMonth(userId: string, dates: MonthDates): Promise<ReadingMonth> {
  const rows = await statsModel.listMonthBooks(userId, dates);
  const days = calendarDays(
    rows.map(({ id, coverUrl, book, sessions, readThroughs }) => ({
      id,
      title: book.title,
      coverUrl: coverUrl ?? book.coverUrl,
      read: sessions.map(({ date }) => date),
      finished: readThroughs.flatMap(({ endedAt }) => endedAt ?? []),
    })),
  );
  return { month: dates.month, days };
}

// The books finished in each month of a year. A reread counts again, as in the goal.
export async function getFinishedByMonth(userId: string, year: number): Promise<FinishedMonth[]> {
  const { startDate, endDate } = goalYear(year);
  const rows = await statsModel.listFinishedReads(userId, startDate, endDate);
  const reads = rows.flatMap(({ id, endedAt, userBook }) => {
    if (!endedAt) return [];
    const coverUrl = userBook.coverUrl ?? userBook.book.coverUrl;
    return [{ endedAt, book: { readId: id, id: userBook.id, title: userBook.book.title, coverUrl } }];
  });
  return finishedByMonth(year, reads);
}

// The books finished in each month of every year, for the notebook's chart (11i1). A
// month's count is the dashboard's.
export async function getFinishedYears(userId: string): Promise<FinishedYear[]> {
  const rows = await statsModel.listFinishedDates(userId);
  return finishedByYear(rows.flatMap(({ endedAt, endedAtPrecision }) => (endedAt ? [{ date: endedAt, precision: endedAtPrecision }] : [])));
}

// The books finished in a year by format.
export async function getFormatBreakdown(userId: string, year: number): Promise<FormatBreakdown> {
  const { startDate, endDate } = goalYear(year);
  const rows = await statsModel.listFinishedFormats(userId, startDate, endDate);
  return formatBreakdown(rows.map(({ review, userBook }) => countedFormats(review, userBook.formats)));
}

const cardGenre = ({ genre, genreEdited, book }: Awaited<ReturnType<typeof statsModel.listOwnedGenres>>[number]) =>
  shownGenre(
    { genre: genre?.name ?? null, genreEdited },
    book.genres.map((row) => ({ name: row.genre.name, source: row.source, createdAt: row.createdAt })),
  );

// The books finished in a year by genre, the one each shows on its card.
export async function getGenreBreakdown(userId: string, year: number): Promise<GenreBreakdown> {
  const { startDate, endDate } = goalYear(year);
  const rows = await statsModel.listFinishedGenres(userId, startDate, endDate);
  return genreBreakdown(rows.map(({ userBook }) => cardGenre(userBook)));
}

// How many books were finished in a year, which decides the pages of its mosaic.
export async function getFinishedCount(userId: string, year: number): Promise<number> {
  const { startDate, endDate } = goalYear(year);
  return statsModel.countFinishedReads(userId, startDate, endDate);
}

// A year's mosaic (11f): a square for each finished read, a reread too, with the
// reader's own page count and genre over the catalog's.
export async function getMosaic(userId: string, year: number): Promise<Mosaic> {
  const { startDate, endDate } = goalYear(year);
  const [owned, reads] = await Promise.all([
    statsModel.listOwnedGenres(userId),
    statsModel.listMosaicReads(userId, startDate, endDate),
  ]);
  const genres = mosaicGenres(owned.map(cardGenre));
  const squares = reads.map(({ id, startedAt, startedAtPrecision, endedAt, endedAtPrecision, userBook }) => {
    const read = {
      started: startedAt ? { date: startedAt, precision: startedAtPrecision } : undefined,
      ended: endedAt ? { date: endedAt, precision: endedAtPrecision } : undefined,
      pageCount: userBook.pageCount ?? userBook.book.pageCount,
      genre: cardGenre(userBook),
    };
    return {
      id,
      bands: mosaicBands(read, genres),
      book: { id: userBook.id, title: userBook.book.title },
      days: daysToRead(read),
      pages: read.pageCount || null,
      genre: read.genre,
    };
  });
  return { genres, squares };
}

// The authors of the books finished in a year, the reader's own over the catalog's.
export async function getAuthorBreakdown(userId: string, year: number): Promise<AuthorBreakdown> {
  const { startDate, endDate } = goalYear(year);
  const rows = await statsModel.listFinishedAuthors(userId, startDate, endDate);
  return authorBreakdown(rows.map(({ userBook: { authors, book } }) => (authors.length ? authors : book.authors)));
}

const pagesOf = ({ id, coverUrl, pageCount, book }: Awaited<ReturnType<typeof statsModel.listFinishedPages>>[number]["userBook"]) => ({
  book: { id, title: book.title, coverUrl: coverUrl ?? book.coverUrl },
  pageCount: pageCount ?? book.pageCount,
});

// The pages of the books finished in a year, by the reader's own page count over
// the catalog's, whatever format they were read in.
export async function getPageTotal(userId: string, year: number): Promise<PageTotal> {
  const { startDate, endDate } = goalYear(year);
  const rows = await statsModel.listFinishedPages(userId, startDate, endDate);
  return pageTotal(rows.map(({ userBook }) => pagesOf(userBook)));
}

// A year counted month by month (11i2), with the reader's own details over the catalog's.
export async function getYearNumbers(userId: string, year: number): Promise<YearNumbers> {
  const { startDate, endDate } = goalYear(year);
  const rows = await statsModel.listNumberedReads(userId, startDate, endDate);
  return yearNumbers(
    rows.map(({ userBook: { id: bookId, coverUrl, pageCount, formats, book, readThroughs }, review, ...read }) => ({
      ...read,
      book: { id: bookId, title: book.title, coverUrl: coverUrl ?? book.coverUrl },
      pageCount: pageCount ?? book.pageCount,
      formats: countedFormats(review, formats),
      finished: readThroughs,
    })),
  );
}

// The books the reader got in a notebook's year and in the ones before it, by the years in
// their timezone.
export async function getBooksAdded(userId: string, year: number): Promise<AddedYear[]> {
  const [books, user] = await Promise.all([statsModel.listOwnedBooks(userId), findUserById(userId)]);
  const toDay = daysIn(user?.timeZone);
  return booksAdded(books.map((book) => ({ ...book, addedAt: toDay(book.addedAt) })), year);
}

// A notebook's year against the year before it (11i4), the reader's own details over the
// catalog's.
export async function getThenVsNow(userId: string, year: number, now: Date): Promise<ThenVsNow> {
  const rows = await statsModel.listComparedReads(userId, goalYear(year - 1).startDate, goalYear(year).endDate);
  const reads = rows.map(({ userBook, review, ...read }) => ({
    ...read,
    ...pagesOf(userBook),
    formats: countedFormats(review, userBook.formats),
    genre: cardGenre(userBook),
  }));
  return thenVsNow(comparedReads(reads, year, now));
}

// A year's fastest read, longest book and the like (11i8), the reader's own details over the
// catalog's.
export async function getYearRecords(userId: string, year: number): Promise<YearRecords> {
  const { startDate, endDate } = goalYear(year);
  const [reads, books] = await Promise.all([
    statsModel.listRecordReads(userId, startDate, endDate),
    statsModel.listRecordBooks(userId, startDate, endDate),
  ]);
  return yearRecords(
    reads.map(({ id, userBook, ...read }) => ({
      ...read,
      ...pagesOf(userBook),
      authors: userBook.authors.length ? userBook.authors : userBook.book.authors,
      acquiredAt: userBook.acquiredAt,
      acquiredAtPrecision: userBook.acquiredAtPrecision,
      otherReads: userBook.readThroughs.filter((other) => other.id !== id),
    })),
    books.map(({ sessions, ...userBook }) => ({ ...pagesOf(userBook), sessions })),
    year,
  );
}
