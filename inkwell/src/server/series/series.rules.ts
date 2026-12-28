import type { TrackedSeries } from "@/types/series.type";

export const SERIES_NAME_MAX = 60;
export const SERIES_BOOKS_MAX = 60;
// More than anyone tracks in a year; it only keeps the list from growing forever.
export const SERIES_PER_YEAR = 100;

// The squares side by side before going on to another line.
export const SQUARES_PER_LINE = 10;

// The room on a page, and what a series takes of it: its name with the space
// around it, and each line of squares. In half lines of squares: six series of one
// line fill a phone's page.
const PAGE_ROOM = 30;
const NAME_ROOM = 3;
const LINE_ROOM = 2;

const roomFor = ({ bookCount }: Pick<TrackedSeries, "bookCount">) =>
  NAME_ROOM + LINE_ROOM * Math.ceil(bookCount / SQUARES_PER_LINE);

// The series on each page of the tracker, in order and never cut in two. With
// none there's still a page, to add one.
export function seriesPages<T extends Pick<TrackedSeries, "bookCount">>(list: readonly T[]): T[][] {
  const pages: T[][] = [[]];
  let left = PAGE_ROOM;
  for (const series of list) {
    const room = roomFor(series);
    if (room > left && pages[pages.length - 1].length > 0) {
      pages.push([]);
      left = PAGE_ROOM;
    }
    pages[pages.length - 1].push(series);
    left -= room;
  }
  return pages;
}

// Whether two names are the same series, however they're written.
export const isSameSeries = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base", ignorePunctuation: true }) === 0;
