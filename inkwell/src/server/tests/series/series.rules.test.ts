import { describe, expect, it } from "vitest";
import { isSameSeries, SERIES_BOOKS_MAX, SERIES_PER_YEAR, seriesPages } from "@/server/series/series.rules";

describe("seriesPages", () => {
  const counts = (...books: number[]) => seriesPages(books.map((bookCount) => ({ bookCount }))).map((page) => page.map(({ bookCount }) => bookCount));

  it("has a page to add one on when there are none", () => {
    expect(seriesPages([])).toEqual([[]]);
  });

  it("goes on to another page after six short ones, or fewer long ones", () => {
    expect(counts(7, 10, 1, 3, 5, 8)).toEqual([[7, 10, 1, 3, 5, 8]]);
    expect(counts(7, 10, 1, 3, 5, 8, 2)).toEqual([[7, 10, 1, 3, 5, 8], [2]]);
    expect(counts(7, 11, 1, 3, 5, 8)).toEqual([[7, 11, 1, 3, 5], [8]]);
  });

  it("never loses one, leaves a page empty or cuts one in two", () => {
    const books = Array.from({ length: SERIES_PER_YEAR }, (_, index) => ((index * 37) % SERIES_BOOKS_MAX) + 1);
    expect(counts(...books).flat()).toEqual(books);
    expect(counts(...books).every((page) => page.length > 0)).toBe(true);
    expect(counts(SERIES_BOOKS_MAX, SERIES_BOOKS_MAX, SERIES_BOOKS_MAX)).toEqual([[SERIES_BOOKS_MAX, SERIES_BOOKS_MAX], [SERIES_BOOKS_MAX]]);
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
