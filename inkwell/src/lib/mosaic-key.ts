import { DAY_BAND_NAMES, OTHER_GENRE_BAND, PAGE_BAND_NAMES } from "@/server/stats/mosaic.rules";
import type { MosaicBands, MosaicDetail } from "@/types/stats.type";

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(2026, month)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" }),
);

// The colors are in globals.css.
export const bandColor = (detail: keyof MosaicBands, band: number) => `var(--mosaic-${detail}-${band + 1})`;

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
