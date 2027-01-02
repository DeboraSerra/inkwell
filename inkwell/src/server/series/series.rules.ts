import { ReadingStatus } from "@/generated/prisma/enums";
import { ValidationError } from "@/server/errors";
import type { SeriesBook, SeriesBookState, SquareChoice, TrackedSeries } from "@/types/series.type";

// The number of books is too small for the squares in use.
export class FewerSquaresError extends ValidationError {}

export const SERIES_NAME_MAX = 60;
export const SERIES_BOOKS_MAX = 60;
// More than anyone tracks in a year; it only keeps the list from growing forever.
export const SERIES_PER_YEAR = 100;

// The squares side by side before going on to another line.
export const SQUARES_PER_LINE = 10;

// What a page has room for, in pixels, on the smallest notebook with two pages
// side by side and with one: under the title and above "Add a series", with the
// space after each series. A line of the name is as tall as a line of squares.
const WIDE_ROOM = { page: 455, gap: 16 };
const NARROW_ROOM = { page: 424, gap: 12 };
const LINE = 24;

// Beside the squares, a long name goes on to a second line. How wide the paper is
// there, less what's between the name and the squares, and about how wide a letter is.
const WIDE_LINE = 316;
const LETTER = 8;

// How tall a series is: on one page its squares are under its name, not beside it.
function heightOf({ name, bookCount }: Pick<TrackedSeries, "name" | "bookCount">, isWide: boolean) {
  const squares = Math.ceil(bookCount / SQUARES_PER_LINE);
  if (!isWide) return (1 + squares) * LINE + NARROW_ROOM.gap;
  const nameRoom = WIDE_LINE - Math.min(bookCount, SQUARES_PER_LINE) * LINE;
  const nameLines = name.length * LETTER > nameRoom ? 2 : 1;
  return Math.max(nameLines, squares) * LINE + WIDE_ROOM.gap;
}

// The series on each page of the tracker, in order and never cut in two. A page
// is filled before the next one starts, so a notebook with two pages side by side
// takes fewer. With none there's still a page, to add one.
export function seriesPages<T extends Pick<TrackedSeries, "name" | "bookCount">>(list: readonly T[], isWide: boolean): T[][] {
  const { page: room } = isWide ? WIDE_ROOM : NARROW_ROOM;
  const pages: T[][] = [[]];
  let left = room;
  for (const series of list) {
    const height = heightOf(series, isWide);
    if (height > left && pages[pages.length - 1].length > 0) {
      pages.push([]);
      left = room;
    }
    pages[pages.length - 1].push(series);
    left -= height;
  }
  return pages;
}

// Whether two names are the same series, however they're written.
export const isSameSeries = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base", ignorePunctuation: true }) === 0;

const LIST_NOTES: Record<ReadingStatus, string> = {
  WISHLIST: "On your wishlist",
  TO_READ: "On your TBR",
  READING: "Reading now",
  FINISHED: "Finished",
  DNF: "Didn't finish",
};

// How a book's square looks in a year's notebook. It's painted if the book was
// finished by the end of that year, or on a day nobody wrote down. It's in ink
// unless the book is only wished for: one read without owning it was still had.
export function seriesBookLook({ status, finished }: SeriesBookState, year: number): Pick<SeriesBook, "paint" | "isInk" | "note" | "readId"> {
  const isInk = status !== ReadingStatus.WISHLIST;
  const readIn = (wanted: number) => finished.find(({ endedAt }) => endedAt?.getUTCFullYear() === wanted)?.id;
  const years = finished.flatMap(({ endedAt }) => endedAt?.getUTCFullYear() ?? []);
  if (years.includes(year)) return { paint: "now", isInk, note: `Finished in ${year}`, readId: readIn(year) };
  const before = years.filter((other) => other < year);
  const last = Math.max(...before);
  if (before.length > 0) return { paint: "before", isInk, note: `Finished in ${last}`, readId: readIn(last) };
  const isUndated = finished.length > years.length || (finished.length === 0 && status === ReadingStatus.FINISHED);
  if (isUndated) return { paint: "before", isInk, note: "Finished" };
  if (years.length > 0) return { paint: null, isInk, note: `Finished after ${year}` };
  return { paint: null, isInk, note: LIST_NOTES[status] };
}

// Whether a year ended with a square that isn't painted, seen from that year.
export const isUnfinished = ({ bookCount, books }: Pick<TrackedSeries, "bookCount" | "books">) =>
  books.filter(({ paint }) => paint).length < bookCount;

// The last square in use, or 0.
export const lastSquare = (books: readonly Pick<SquareChoice, "square">[]) => Math.max(0, ...books.map(({ square }) => square));
