import "server-only";
import { getReaderDay } from "@/server/auth/reader-day.service";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { findUserBooks, listLibraryCovers } from "@/server/library/library.model";
import { requireOpenYear } from "@/server/notebook/notebook.rules";
import { getJournalYears } from "@/server/stats/stats.service";
import type { ListedBook } from "@/types/books.type";
import type { NewSeries, SeriesDetails, SquareChoice, TrackedSeries } from "@/types/series.type";
import type { Tx } from "@/types/server.type";
import { FewerSquaresError, isSameSeries, isUnfinished, lastSquare, SERIES_PER_YEAR, seriesBookLook, seriesPages } from "./series.rules";
import * as seriesModel from "./tracked-series.model";

const GONE = "That series isn't in your journal anymore. Reload the page.";

// The series a reader tracks in a year, in order, with their books as that year sees them.
export async function getTrackedSeries(userId: string, year: number, tx?: Tx): Promise<TrackedSeries[]> {
  const list = await seriesModel.listTrackedSeries(userId, year, tx);
  return list.map(({ id, name, bookCount, books }) => ({
    id,
    name,
    bookCount,
    books: books.map(({ square, userBook }) => ({
      id: userBook.id,
      title: userBook.book.title,
      square,
      ...seriesBookLook({ status: userBook.status, finished: userBook.readThroughs }, year),
    })),
  }));
}

// How many of the year before's series a new year can take.
export async function countUnfinished(userId: string, year: number): Promise<number> {
  return (await getTrackedSeries(userId, year - 1)).filter(isUnfinished).length;
}

// The whole library, wished for and read books too, to choose a series' books from.
export async function listLibrary(userId: string): Promise<ListedBook[]> {
  const rows = await listLibraryCovers(userId);
  return rows.map(({ id, authors, coverUrl, book }) => ({
    id,
    title: book.title,
    authors: authors.length ? authors : book.authors,
    coverUrl: coverUrl ?? book.coverUrl,
  }));
}

const refuseRepeated = (others: readonly { name: string }[], name: string) => {
  const same = others.find((other) => isSameSeries(other.name, name));
  if (same) throw new ValidationError(`${same.name} is already on this year's list.`);
};

// Which page of the tracker a series is on, as the list is now. `isWide` is
// whether the reader's notebook has two pages side by side.
async function pageOf(userId: string, year: number, id: string, isWide: boolean) {
  const pages = seriesPages(await seriesModel.listTrackedSeries(userId, year), isWide);
  return Math.max(0, pages.findIndex((page) => page.some((series) => series.id === id))) + 1;
}

const requireJournal = async (userId: string, year: number) => {
  const today = await getReaderDay(userId);
  if (!(await getJournalYears(userId, today)).includes(year)) throw new NotFoundError("There's no journal for that year.");
  requireOpenYear(year, today);
};

// Copies the year before's unfinished series to the end of a year's list, with the
// books in their squares, and says how many. Those already on it are left alone.
// They're the new year's own from then on.
export async function bringUnfinished(userId: string, year: number): Promise<number> {
  await requireJournal(userId, year);
  return transaction(async (tx) => {
    await seriesModel.lockSeriesLists(userId, tx);
    const there = await seriesModel.listTrackedSeries(userId, year, tx);
    const unfinished = (await getTrackedSeries(userId, year - 1, tx)).filter(isUnfinished);
    const missing = unfinished
      .filter(({ name }) => !there.some((other) => isSameSeries(other.name, name)))
      .slice(0, Math.max(0, SERIES_PER_YEAR - there.length));
    let position = there.at(-1)?.position ?? 0;
    for (const { name, bookCount, books } of missing) {
      position += 1;
      const { id } = await seriesModel.createTrackedSeries(userId, { name, bookCount, year, position }, tx);
      await seriesModel.replaceSeriesBooks(userId, id, books.map((book) => ({ square: book.square, bookId: book.id })), tx);
    }
    return missing.length;
  });
}

async function requireOwnBooks(userId: string, choices: readonly SquareChoice[], tx: Tx) {
  const own = await findUserBooks(userId, choices.map(({ bookId }) => bookId), tx);
  if (own.length < choices.length) throw new ValidationError("Some of those books aren't in your library anymore. Choose them again.");
}

// Adds a series at the end of a year's list, with the books chosen for it, and
// says which page it's on.
export async function addSeries(userId: string, year: number, { books, ...series }: NewSeries, isWide: boolean): Promise<number> {
  await requireJournal(userId, year);
  const list = await seriesModel.listTrackedSeries(userId, year);
  refuseRepeated(list, series.name);
  if (list.length >= SERIES_PER_YEAR) throw new ValidationError(`A year can have at most ${SERIES_PER_YEAR} series.`);
  const position = (list.at(-1)?.position ?? 0) + 1;
  const id = await transaction(async (tx) => {
    if (books.length > 0) await requireOwnBooks(userId, books, tx);
    const created = await seriesModel.createTrackedSeries(userId, { ...series, year, position }, tx);
    await seriesModel.replaceSeriesBooks(userId, created.id, books, tx);
    return created.id;
  });
  return pageOf(userId, year, id, isWide);
}

// The books in the squares a smaller number would take away.
function refuseLost(books: readonly { square: number; userBook: { book: { title: string } } }[], bookCount: number) {
  const lost = books.filter(({ square }) => square > bookCount).map(({ userBook }) => userBook.book.title);
  if (lost.length === 0) return;
  const others = lost.length > 1 ? ` and ${lost.length - 1} more` : "";
  throw new FewerSquaresError(`${lost[0]}${others} would lose ${lost.length > 1 ? "their squares" : "its square"}. Change the books first.`);
}

// Changes one, and says which page it's on: with more squares it can move.
export async function editSeries(userId: string, id: string, series: SeriesDetails, isWide: boolean): Promise<number> {
  const year = await transaction(async (tx) => {
    await seriesModel.lockTrackedSeries(userId, id, tx);
    const found = await seriesModel.findTrackedSeries(userId, id, tx);
    if (!found) throw new NotFoundError(GONE);
    requireOpenYear(found.year, await getReaderDay(userId, tx));
    const list = await seriesModel.listTrackedSeries(userId, found.year, tx);
    refuseRepeated(list.filter((other) => other.id !== id), series.name);
    refuseLost(list.find((other) => other.id === id)?.books ?? [], series.bookCount);
    await seriesModel.updateTrackedSeries(userId, id, series, tx);
    return found.year;
  });
  return pageOf(userId, year, id, isWide);
}

// Puts books in a series' squares, instead of those that were there. One past
// the last square adds squares.
export async function chooseBooks(userId: string, id: string, choices: SquareChoice[], isWide: boolean): Promise<number> {
  const year = await transaction(async (tx) => {
    await seriesModel.lockTrackedSeries(userId, id, tx);
    const found = await seriesModel.findTrackedSeries(userId, id, tx);
    if (!found) throw new NotFoundError(GONE);
    requireOpenYear(found.year, await getReaderDay(userId, tx));
    await requireOwnBooks(userId, choices, tx);
    await seriesModel.replaceSeriesBooks(userId, id, choices, tx);
    const last = lastSquare(choices);
    if (last > found.bookCount) await seriesModel.updateBookCount(userId, id, last, tx);
    return found.year;
  });
  return pageOf(userId, year, id, isWide);
}

export async function removeSeries(userId: string, id: string) {
  const found = await seriesModel.findTrackedSeries(userId, id);
  if (found) requireOpenYear(found.year, await getReaderDay(userId));
  if (!(await seriesModel.deleteTrackedSeries(userId, id))) throw new NotFoundError(GONE);
}
