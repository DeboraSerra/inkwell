import { DAY_BAND_NAMES, MOSAIC_COLUMNS, OTHER_GENRE_BAND, PAGE_BAND_NAMES } from "@/server/stats/mosaic.rules";
import type { MosaicBands, MosaicDetail, MosaicSquare } from "@/types/stats.type";

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(2026, month)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" }),
);

// The colors are in globals.css. What isn't known has the same one in every triangle, so
// only a square with no book is blank.
export const bandColor = (detail: keyof MosaicBands, band: number | null) =>
  band === null ? "var(--mosaic-unknown)" : `var(--mosaic-${detail}-${band + 1})`;

// The mosaic's four triangles in their order, clockwise from the left, with every
// band of each.
export const mosaicKey = (genres: readonly string[]): MosaicDetail[] => [
  { detail: "month", title: "Month finished", side: "left", bands: MONTHS.map((name, band) => ({ name, band })) },
  { detail: "days", title: "Days it took", side: "top", bands: DAY_BAND_NAMES.map((name, band) => ({ name, band })) },
  { detail: "pages", title: "Pages", side: "right", bands: PAGE_BAND_NAMES.map((name, band) => ({ name, band })) },
  {
    detail: "genre",
    title: "Genre",
    side: "bottom",
    bands: [...genres.map((name, band) => ({ name, band })), { name: "Other", band: OTHER_GENRE_BAND }],
  },
];

const UNKNOWN = "Not known";
const daysText = (days: number) => (days === 1 ? "1 day" : `${days} days`);

// What a square's four triangles stand for, in words, in the key's order.
export const squareDetails = ({ bands, days, pages, genre }: MosaicSquare): { detail: keyof MosaicBands; name: string; value: string }[] => [
  { detail: "month", name: "Month finished", value: bands.month === null ? UNKNOWN : MONTHS[bands.month] },
  { detail: "days", name: "Days it took", value: days === null ? UNKNOWN : daysText(days) },
  { detail: "pages", name: "Pages", value: pages === null ? UNKNOWN : String(pages) },
  { detail: "genre", name: "Genre", value: genre ?? UNKNOWN },
];

export const goalText = (goal: number) => `Reached the goal of ${goal} ${goal === 1 ? "book" : "books"}`;

// `goal` only for the book that reached it.
export const squareLabel = (square: MosaicSquare, goal?: number) =>
  `${square.book.title}. ${squareDetails(square)
    .map(({ name, value }) => `${name}: ${value}`)
    .join(", ")}${goal === undefined ? "" : `. ${goalText(goal)}`}`;

// The square a key goes to from another, both by their place among the `count`
// filled ones. Undefined for a key that isn't for moving.
export function squareAfterKey(from: number, count: number, key: string): number | undefined {
  const rowStart = from - (from % MOSAIC_COLUMNS);
  const rowEnd = Math.min(rowStart + MOSAIC_COLUMNS, count) - 1;
  switch (key) {
    case "ArrowRight":
      return Math.min(from + 1, count - 1);
    case "ArrowLeft":
      return Math.max(from - 1, 0);
    case "ArrowDown":
      return from + MOSAIC_COLUMNS < count ? from + MOSAIC_COLUMNS : from;
    case "ArrowUp":
      return from >= MOSAIC_COLUMNS ? from - MOSAIC_COLUMNS : from;
    case "Home":
      return rowStart;
    case "End":
      return rowEnd;
    default:
      return undefined;
  }
}
