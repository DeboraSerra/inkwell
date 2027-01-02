import { describe, expect, it } from "vitest";
import { ReadingStatus } from "@/generated/prisma/enums";
import { isSameSeries, isUnfinished, lastSquare, SERIES_BOOKS_MAX, SERIES_PER_YEAR, seriesBookLook, seriesPages } from "@/server/series/series.rules";

describe("seriesPages", () => {
  const counts = (isWide: boolean, books: number[], name = "Dune") =>
    seriesPages(books.map((bookCount) => ({ name, bookCount })), isWide).map((page) => page.map(({ bookCount }) => bookCount));
  const short = (length: number) => Array<number>(length).fill(7);

  it.each([true, false])("has a page to add one on when there are none (wide: %s)", (isWide) => {
    expect(seriesPages([], isWide)).toEqual([[]]);
  });

  it.each([
    [true, 11],
    [false, 7],
  ])("fills a page before starting another (wide: %s)", (isWide, full) => {
    expect(counts(isWide, short(full))).toHaveLength(1);
    expect(counts(isWide, short(full + 1)).map((page) => page.length)).toEqual([full, 1]);
  });

  it("fits fewer with more squares, or with long names beside them", () => {
    expect(counts(false, [...short(6), 11])).toEqual([short(6), [11]]);
    expect(counts(true, [...short(10), 11])).toEqual([short(10), [11]]);
    expect(counts(true, short(11), "A Court of Thorns and Roses")[0]).toHaveLength(7);
    // Under the name they don't compete for room, and it's cut to one line.
    expect(counts(false, short(7), "A Court of Thorns and Roses")).toHaveLength(1);
  });

  it.each([true, false])("never loses one, leaves a page empty or cuts one in two (wide: %s)", (isWide) => {
    const books = Array.from({ length: SERIES_PER_YEAR }, (_, index) => ((index * 37) % SERIES_BOOKS_MAX) + 1);
    expect(counts(isWide, books).flat()).toEqual(books);
    expect(counts(isWide, books).every((page) => page.length > 0)).toBe(true);
  });
});

it.each([
  ["Harry Potter", "harry potter", true],
  ["Sarah J. Maas", "Sarah J Maas", true],
  ["Os Maias", "Os Maiás", true],
  ["Harry Potter", "Harry Porter", false],
])("isSameSeries(%s, %s) is %s", (a, b, same) => {
  expect(isSameSeries(a, b)).toBe(same);
});

describe("seriesBookLook", () => {
  const { WISHLIST, TO_READ, READING, FINISHED, DNF } = ReadingStatus;
  const on = (...dates: (string | null)[]) => dates.map((date) => ({ endedAt: date ? new Date(date) : null }));

  it.each([
    ["finished this year", FINISHED, on("2026-01-01"), "now", "Finished in 2026"],
    ["on the year's last day", FINISHED, on("2026-12-31"), "now", "Finished in 2026"],
    ["finished before", FINISHED, on("2024-03-02", "2025-12-31"), "before", "Finished in 2025"],
    ["read again this year", FINISHED, on("2020-01-01", "2026-05-05"), "now", "Finished in 2026"],
    ["read again later", FINISHED, on("2020-01-01", "2027-05-05"), "before", "Finished in 2020"],
    ["finished later", FINISHED, on("2027-01-01"), null, "Finished after 2026"],
    ["finished with no date", FINISHED, on(null), "before", "Finished"],
    ["finished with no read", FINISHED, on(), "before", "Finished"],
    ["being read again", READING, on("2025-01-01"), "before", "Finished in 2025"],
    ["being read", READING, on(), null, "Reading now"],
    ["on the TBR", TO_READ, on(), null, "On your TBR"],
    ["given up", DNF, on(), null, "Didn't finish"],
  ] as const)("is painted and says so for a book %s", (_name, status, finished, paint, note) => {
    expect(seriesBookLook({ status, finished }, 2026)).toEqual({ paint, note, isInk: true });
  });

  it("is in pencil only on the wishlist", () => {
    expect(seriesBookLook({ status: WISHLIST, finished: [] }, 2026)).toEqual({ paint: null, note: "On your wishlist", isInk: false });
  });
});

it("lastSquare is the last in use, or 0", () => {
  expect([lastSquare([]), lastSquare([{ square: 4 }, { square: 9 }, { square: 2 }])]).toEqual([0, 9]);
});

it("isUnfinished until every square is painted", () => {
  const book = (square: number, paint: "now" | "before" | null) => ({ id: `${square}`, title: "", square, paint, isInk: true, note: "" });
  expect(isUnfinished({ bookCount: 2, books: [book(1, "before"), book(2, "now")] })).toBe(false);
  expect(isUnfinished({ bookCount: 2, books: [book(1, "before"), book(2, null)] })).toBe(true);
  // An empty square is a book not read.
  expect(isUnfinished({ bookCount: 3, books: [book(1, "before"), book(2, "now")] })).toBe(true);
});

it("knows the read a square's color is from", () => {
  const finished = [{ id: "later", endedAt: new Date("2027-05-05") }, { id: "now", endedAt: new Date("2026-05-05") }, { id: "before", endedAt: new Date("2020-01-01") }];
  const readIn = (year: number) => seriesBookLook({ status: ReadingStatus.FINISHED, finished }, year).readId;
  expect([2026, 2025, 2019].map(readIn)).toEqual(["now", "before", undefined]);
});
