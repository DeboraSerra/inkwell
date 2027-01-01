// The mosaic in a year's notebook (11f): a square for each finished read, cut into
// four triangles colored by its month, days, pages and genre. A band is a place in
// that detail's list, from 0, and an unknown detail has none.
import { DatePrecision } from "@/generated/prisma/enums";
import { daysToRead } from "@/server/library/read-label.rules";
import type { FinaleKind } from "@/types/journal.type";
import type { MosaicBands, MosaicRead } from "@/types/stats.type";

// Rows of 10 squares, easy to count, as asked by the user (F13), and 14 of them fill a page.
export const MOSAIC_COLUMNS = 10;
export const MOSAIC_PER_PAGE = MOSAIC_COLUMNS * 14;

// How many pages a year's mosaic takes: its key, a page of squares, and another
// only once there's a read for its first square.
export const mosaicPageCount = (finished: number) => 1 + Math.max(1, Math.ceil(finished / MOSAIC_PER_PAGE));

// What a page of squares ends in when it opens (11f5): fireworks when it's full,
// or confetti while the books are just as many as the year's goal. The next one
// finished ends that, and the goal's own square stays marked (goalPlace).
export function mosaicFinale(onPage: number, finished: number, goal: number | null): FinaleKind | null {
  if (onPage >= MOSAIC_PER_PAGE) return "fireworks";
  return finished === goal ? "confetti" : null;
}

// Where on a page the book that reached the goal is, by how many come `before` the
// page's own, or undefined when it's on another one or isn't reached.
export function goalPlace(before: number, onPage: number, goal: number | null): number | undefined {
  if (goal === null || goal <= before || goal > before + onPage) return undefined;
  return goal - before - 1;
}

// The most pages of each band but the last, which is anything longer.
const PAGE_LIMITS = [100, 150, 200, 250, 300, 350, 400, 450];
// 1 to 11 days, then 12 or more.
const DAY_BANDS = 12;
const GENRE_BANDS = 9;

// Each band in words, in the order of the bands.
export const PAGE_BAND_NAMES = [
  ...PAGE_LIMITS.map((limit, band) => (band === 0 ? `Up to ${limit}` : `${PAGE_LIMITS[band - 1] + 1}–${limit}`)),
  `Over ${PAGE_LIMITS.at(-1)}`,
];
export const DAY_BAND_NAMES = Array.from({ length: DAY_BANDS }, (_, band) => {
  if (band === DAY_BANDS - 1) return `${DAY_BANDS} or more`;
  return band === 0 ? "1 day" : `${band + 1} days`;
});

// The band of a genre that isn't one of the reader's: always the last.
export const OTHER_GENRE_BAND = GENRE_BANDS;

// The genres with a color of their own: the ones most of the reader's owned books
// have, ties by name.
export function mosaicGenres(owned: readonly (string | null)[]): string[] {
  const counts = new Map<string, number>();
  for (const genre of owned) if (genre) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  return [...counts]
    .sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .slice(0, GENRE_BANDS)
    .map(([genre]) => genre);
}

function pagesBand(pageCount: number | null) {
  if (!pageCount) return null;
  const band = PAGE_LIMITS.findIndex((limit) => pageCount <= limit);
  return band === -1 ? PAGE_LIMITS.length : band;
}

function genreBand(genre: string | null, genres: readonly string[]) {
  if (!genre) return null;
  const band = genres.indexOf(genre);
  return band === -1 ? OTHER_GENRE_BAND : band;
}

export function mosaicBands({ started, ended, pageCount, genre }: MosaicRead, genres: readonly string[]): MosaicBands {
  const days = daysToRead({ started, ended });
  return {
    month: ended && ended.precision !== DatePrecision.YEAR ? ended.date.getUTCMonth() : null,
    days: days ? Math.min(days, DAY_BANDS) - 1 : null,
    pages: pagesBand(pageCount),
    genre: genreBand(genre, genres),
  };
}
