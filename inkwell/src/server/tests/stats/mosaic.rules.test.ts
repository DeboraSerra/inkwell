import { describe, expect, it } from "vitest";
import { DatePrecision } from "@/generated/prisma/enums";
import { goalPlace, MOSAIC_COLUMNS, MOSAIC_PER_PAGE, mosaicBands, mosaicFinale, mosaicGenres, mosaicPageCount, OTHER_GENRE_BAND } from "@/server/stats/mosaic.rules";

const { DAY, MONTH, YEAR } = DatePrecision;
const at = (iso: string, precision: DatePrecision = DAY) => ({ date: new Date(`${iso}T00:00:00Z`), precision });
const read = { started: at("2026-03-01"), ended: at("2026-03-04"), pageCount: 320, genre: "Fantasy" };
const genres = ["Romance", "Fantasy"];

describe("mosaicBands", () => {
  it("gives a read its four bands", () => {
    expect(mosaicBands(read, genres)).toEqual({ month: 2, days: 3, pages: 5, genre: 1 });
  });

  it.each([
    ["2026-01-01", 0],
    ["2026-01-31", 0],
    ["2026-12-31", 11],
  ])("puts a read finished on %s in month %i", (ended, month) => {
    expect(mosaicBands({ ...read, ended: at(ended) }, genres).month).toBe(month);
  });

  it.each([
    ["2026-03-20", 0],
    ["2026-03-19", 1],
    ["2026-03-10", 10],
    ["2026-03-09", 11],
    ["2025-03-20", 11],
  ])("counts both days for a read from %s to 20 March", (started, days) => {
    expect(mosaicBands({ ...read, started: at(started), ended: at("2026-03-20") }, genres).days).toBe(days);
  });

  it.each([
    [1, 0], [100, 0], [101, 1], [150, 1], [151, 2], [200, 2], [201, 3], [250, 3], [251, 4], [300, 4],
    [301, 5], [350, 5], [351, 6], [400, 6], [401, 7], [450, 7], [451, 8], [1200, 8],
  ])("puts %i pages in band %i", (pageCount, pages) => {
    expect(mosaicBands({ ...read, pageCount }, genres).pages).toBe(pages);
  });

  it("puts a genre with no color of its own in the last band", () => {
    expect(mosaicBands({ ...read, genre: "War" }, genres).genre).toBe(OTHER_GENRE_BAND);
  });

  it("never guesses what isn't known", () => {
    expect(mosaicBands({ pageCount: null, genre: null }, genres)).toEqual({ month: null, days: null, pages: null, genre: null });
    expect(mosaicBands({ ...read, pageCount: 0 }, genres).pages).toBeNull();
    expect(mosaicBands({ ...read, started: undefined }, genres)).toMatchObject({ month: 2, days: null });
    expect(mosaicBands({ ...read, started: at("2026-03-01", MONTH) }, genres).days).toBeNull();
    expect(mosaicBands({ ...read, ended: at("2026-03-01", MONTH) }, genres)).toMatchObject({ month: 2, days: null });
    expect(mosaicBands({ ...read, ended: at("2026-01-01", YEAR) }, genres)).toMatchObject({ month: null, days: null });
  });
});

it("has rows of 10 squares, all of them full", () => {
  expect([MOSAIC_COLUMNS, MOSAIC_PER_PAGE]).toEqual([10, 140]);
});

it.each([[0, 2], [1, 2], [140, 2], [141, 3], [281, 4]])("takes, with the key, for %i books %i pages", (finished, count) => {
  expect(mosaicPageCount(finished)).toBe(count);
});

it.each([
  ["below the goal", 23, 23, 24, null],
  ["at the goal", 24, 24, 24, "confetti"],
  ["with no goal", 24, 24, null, null],
  ["on a full page, whatever the goal", 140, 140, 24, "fireworks"],
  ["on a full page with no goal", 140, 150, null, "fireworks"],
  ["once another book is finished", 25, 25, 24, null],
  ["on the page after a full one", 12, 152, 152, "confetti"],
  ["one square short of a full page", 139, 139, null, null],
] as const)("ends %s", (_, onPage, finished, goal, finale) => {
  expect(mosaicFinale(onPage, finished, goal)).toBe(finale);
});

it.each([
  [0, 29, 30, undefined],
  [0, 30, 30, 29],
  [0, 88, 30, 29],
  [88, 12, 30, undefined],
  [88, 12, 88, undefined],
  [88, 12, 89, 0],
  [0, 30, null, undefined],
])("finds the book that reached the goal, after %i books with %i on the page and a goal of %s", (before, onPage, goal, place) => {
  expect(goalPlace(before, onPage, goal)).toBe(place);
});

describe("mosaicGenres", () => {
  it("takes the genres of the owned books, the most owned first and ties by name", () => {
    expect(mosaicGenres(["War", "Romance", null, "Fantasy", "Romance"])).toEqual(["Romance", "Fantasy", "War"]);
    expect(mosaicGenres([null])).toEqual([]);
  });

  it("keeps nine, so the colors can be told apart", () => {
    const owned = Array.from({ length: 12 }, (_, index) => Array.from({ length: 12 - index }, () => `Genre ${index}`)).flat();
    expect(mosaicGenres(owned)).toHaveLength(OTHER_GENRE_BAND);
    expect(mosaicGenres(owned)).not.toContain("Genre 9");
  });
});
