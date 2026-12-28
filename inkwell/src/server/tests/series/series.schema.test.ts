import { describe, expect, it } from "vitest";
import { SERIES_BOOKS_MAX, SERIES_NAME_MAX } from "@/server/series/series.rules";
import { parseChoices, parseNewSeries, parseSeries } from "@/server/series/series.schema";

describe("parseSeries", () => {
  it("reads what was typed, the name on one line", () => {
    expect(parseSeries({ name: "  Harry\n  Potter ", bookCount: " 7 " })).toEqual({ series: { name: "Harry Potter", bookCount: 7 } });
    expect(parseSeries({ name: "a".repeat(SERIES_NAME_MAX), bookCount: String(SERIES_BOOKS_MAX) }).series).toBeTruthy();
  });

  it.each<[string, { name: string; bookCount: string }]>([
    ["name", { name: "  ", bookCount: "7" }],
    ["name", { name: "a".repeat(SERIES_NAME_MAX + 1), bookCount: "7" }],
    ...["", "0", "-1", "2.5", "seven", "1e1", String(SERIES_BOOKS_MAX + 1)].map((bookCount): [string, { name: string; bookCount: string }] => ["bookCount", { name: "Harry Potter", bookCount }]),
  ])("says the %s is wrong in %o", (field, value) => {
    const parsed = parseSeries(value);
    expect(parsed).toMatchObject({ field });
    expect(parsed.error).toBeTruthy();
    expect(parsed.series).toBeUndefined();
  });

  it.each([null, "Harry Potter", {}, { name: "Harry Potter" }, { name: ["a"], bookCount: "7" }, { name: "a", bookCount: 7 }])("refuses %o", (value) => {
    expect(parseSeries(value).error).toMatch(/Reload/);
  });
});

describe("parseChoices", () => {
  const [a, b] = ["0b9b7b0e-6c1e-4d57-9f0e-0a6f3d1f7a11", "0b9b7b0e-6c1e-4d57-9f0e-0a6f3d1f7a12"];

  it("reads which book is in each square, or none", () => {
    const choices = [{ square: 1, bookId: a }, { square: SERIES_BOOKS_MAX, bookId: b }];
    expect(parseChoices(choices)).toEqual(choices);
    expect(parseChoices([])).toEqual([]);
  });

  it.each([
    ["two books in a square", [{ square: 1, bookId: a }, { square: 1, bookId: b }]],
    ["a book twice", [{ square: 1, bookId: a }, { square: 2, bookId: a }]],
    ["a square that can't be", [{ square: 0, bookId: a }]],
    ["one past the most", [{ square: SERIES_BOOKS_MAX + 1, bookId: a }]],
    ["half a square", [{ square: 1.5, bookId: a }]],
    ["not an id", [{ square: 1, bookId: "a" }]],
    ["nothing", undefined],
  ])("refuses %s", (_name, value) => {
    expect(parseChoices(value)).toBeUndefined();
  });
});

describe("parseNewSeries", () => {
  const books = [1, 2, 3].map((square) => ({ square, bookId: `0b9b7b0e-6c1e-4d57-9f0e-0a6f3d1f7a1${square}` }));
  const parse = (bookCount: string, chosen: unknown = books) => parseNewSeries({ name: "Discworld", bookCount, books: chosen });

  it.each([
    ["as many as the books chosen, with no number", " ", 3],
    ["the number, when it's more", "7", 7],
    ["the books, when they're more than the number", "2", 3],
  ])("has %s", (_name, typed, bookCount) => {
    expect(parse(typed)).toEqual({ series: { name: "Discworld", bookCount, books } });
  });

  it("needs a number or some books", () => {
    expect(parse("", [])).toEqual({ field: "bookCount", error: "Choose the books or enter how many there are." });
    expect(parse("4", []).series?.bookCount).toBe(4);
  });

  it("refuses a wrong number or books, whatever else is there", () => {
    expect(parse("900")).toMatchObject({ field: "bookCount" });
    expect(parse("7", [...books, books[0]]).error).toBeTruthy();
    expect(parse("7", undefined).series?.books).toEqual(books);
    expect(parseNewSeries({ name: "Discworld", bookCount: "7" }).error).toMatch(/Reload/);
    expect(parseNewSeries({ name: "", bookCount: "", books })).toMatchObject({ field: "name" });
  });
});
