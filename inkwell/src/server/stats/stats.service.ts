import type { ReadOutcome } from "@/generated/prisma/enums";
import { goalYear } from "@/server/goals/goal.rules";
import { getYearlyGoal } from "@/server/goals/goal.service";
import { shownGenre } from "@/server/library/book-topics.rules";
import { sortReads } from "@/server/library/read-order.rules";
import * as statsModel from "./stats.model";
import type { AuthorBreakdown, CurrentlyReadingList, FinishedMonth, FormatBreakdown, GenreBreakdown, MonthDates, ReadingMonth, ReadingStreak, YearProgress } from "@/types/stats.type";
import { authorBreakdown, calendarDays, dayText, finishedByMonth, formatBreakdown, genreBreakdown, latestStreak, sortByLatestStart } from "./stats.rules";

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

// The books finished this year against the year's goal, when there is one.
export async function getYearProgress(userId: string, now = new Date()): Promise<YearProgress> {
  const { year, startDate, endDate } = goalYear(now);
  const [finished, { target }] = await Promise.all([
    statsModel.countFinishedReads(userId, startDate, endDate),
    getYearlyGoal(userId, now),
  ]);
  return { year, finished, goal: target };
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

// The books finished in each month of this year. A reread counts again, as in the goal.
export async function getFinishedByMonth(userId: string, now = new Date()): Promise<FinishedMonth[]> {
  const { year, startDate, endDate } = goalYear(now);
  const rows = await statsModel.listFinishedReads(userId, startDate, endDate);
  const reads = rows.flatMap(({ id, endedAt, userBook }) => {
    if (!endedAt) return [];
    const coverUrl = userBook.coverUrl ?? userBook.book.coverUrl;
    return [{ endedAt, book: { readId: id, id: userBook.id, title: userBook.book.title, coverUrl } }];
  });
  return finishedByMonth(year, reads);
}

// The books finished this year by format.
export async function getFormatBreakdown(userId: string, now = new Date()): Promise<FormatBreakdown> {
  const { startDate, endDate } = goalYear(now);
  const rows = await statsModel.listFinishedFormats(userId, startDate, endDate);
  return formatBreakdown(rows.map(({ userBook }) => userBook.formats));
}

// The books finished this year by genre, the one each shows on its card.
export async function getGenreBreakdown(userId: string, now = new Date()): Promise<GenreBreakdown> {
  const { startDate, endDate } = goalYear(now);
  const rows = await statsModel.listFinishedGenres(userId, startDate, endDate);
  return genreBreakdown(
    rows.map(({ userBook: { genre, genreEdited, book } }) =>
      shownGenre(
        { genre: genre?.name ?? null, genreEdited },
        book.genres.map((row) => ({ name: row.genre.name, source: row.source, createdAt: row.createdAt })),
      ),
    ),
  );
}

// The authors of the books finished this year, the reader's own over the catalog's.
export async function getAuthorBreakdown(userId: string, now = new Date()): Promise<AuthorBreakdown> {
  const { startDate, endDate } = goalYear(now);
  const rows = await statsModel.listFinishedAuthors(userId, startDate, endDate);
  return authorBreakdown(rows.map(({ userBook: { authors, book } }) => (authors.length ? authors : book.authors)));
}
