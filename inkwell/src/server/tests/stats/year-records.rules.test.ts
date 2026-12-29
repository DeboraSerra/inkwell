import { describe, expect, it } from "vitest";
import { yearRecords } from "@/server/stats/year-records.rules";
import type { RecordBook, RecordRead } from "@/types/stats.type";

const book = (title: string) => ({ id: title, title, coverUrl: null });
const date = (day: string) => new Date(day);
const read = (title: string, started: string | null, ended: string, fields: Partial<RecordRead> = {}): RecordRead => ({
  startedAt: started ? date(started) : null,
  startedAtPrecision: "DAY",
  endedAt: date(ended),
  endedAtPrecision: "DAY",
  acquiredAt: null,
  acquiredAtPrecision: "DAY",
  book: book(title),
  pageCount: null,
  authors: [],
  otherReads: [],
  ...fields,
});
const logged = (title: string, pageCount: number | null, ...days: [day: string, percent: number, readId?: string][]): RecordBook => ({
  book: book(title),
  pageCount,
  sessions: days.map(([day, percent, readThroughId = "r1"]) => ({ readThroughId, date: date(day), percent, createdAt: date(day) })),
});
const records = (reads: RecordRead[], books: RecordBook[] = []) => yearRecords(reads, books, 2026);

it("has nothing for a year with nothing", () => {
  expect(Object.values(records([]))).toEqual(Array.from({ length: 8 }, () => null));
});

describe("the fastest and longest reads", () => {
  it("count the first day and the last, with ties to the one finished first", () => {
    const { fastest, longest } = records([
      read("Dune", "2026-01-01", "2026-01-10"),
      read("Emma", "2026-02-01", "2026-02-01"),
      read("Circe", "2026-03-01", "2026-03-01"),
      read("It", "2026-04-01", "2026-04-10"),
    ]);
    expect(fastest).toEqual({ book: book("Emma"), days: 1 });
    expect(longest).toEqual({ book: book("Dune"), days: 10 });
  });

  it("leave out reads without both days, and have no longest when all are as long", () => {
    const { fastest, longest } = records([
      read("Dune", null, "2026-01-10"),
      read("Emma", "2026-01-01", "2026-05-01", { startedAtPrecision: "MONTH" }),
      read("It", "2026-01-01", "2026-12-31", { endedAtPrecision: "YEAR" }),
      read("Circe", "2026-03-01", "2026-03-02"),
    ]);
    expect(fastest).toEqual({ book: book("Circe"), days: 2 });
    expect(longest).toBeNull();
  });
});

it("finds the longest book among those with a page count", () => {
  const reads = [read("Dune", null, "2026-01-01", { pageCount: 0 }), read("Emma", null, "2026-01-02", { pageCount: 300 }), read("It", null, "2026-01-03")];
  expect(records(reads).longestBook).toEqual({ book: book("Emma"), pages: 300 });
  expect(records([reads[0], reads[2]]).longestBook).toBeNull();
});

describe("the longest wait", () => {
  const acquired = (day: string, fields: Partial<RecordRead> = {}) => read("Dune", "2026-03-01", "2026-03-05", { acquiredAt: date(day), ...fields });

  it("is from getting a book to first starting it", () => {
    expect(records([acquired("2026-02-01")]).wait).toEqual({ book: book("Dune"), days: 28 });
    const later = { startedAt: date("2026-06-01"), endedAt: null };
    expect(records([acquired("2026-02-01", { otherReads: [later] })]).wait?.days).toBe(28);
  });

  it.each([
    ["a book started before it was got", acquired("2026-04-01")],
    ["one started the day it was got", acquired("2026-03-01")],
    ["one got in a month", acquired("2026-02-01", { acquiredAtPrecision: "MONTH" })],
    ["a reread", acquired("2020-01-01", { otherReads: [{ startedAt: null, endedAt: date("2021-01-01") }] })],
    ["a read after another with no dates", acquired("2020-01-01", { otherReads: [{ startedAt: null, endedAt: null }] })],
  ])("leaves out %s", (_, one) => {
    expect(records([one]).wait).toBeNull();
  });
});

describe("the pages of a day", () => {
  it("add up the day's books, with the one most read", () => {
    const { biggestDay, pagesPerDay } = records([], [
      logged("Dune", 1000, ["2026-01-01", 10.5], ["2026-01-02", 15.5]),
      logged("Emma", 200, ["2026-01-02", 50]),
    ]);
    // 105 pages, then 50 and 100.
    expect(biggestDay).toEqual({ book: book("Emma"), day: "2026-01-02", pages: 150 });
    expect(pagesPerDay).toBe(128);
  });

  it("measure from the updates of the year before, which aren't in it", () => {
    const { biggestDay, pagesPerDay } = records([], [logged("Dune", 100, ["2025-12-31", 80], ["2026-01-01", 90], ["2026-01-02", 5, "r2"])]);
    expect(biggestDay).toEqual({ book: book("Dune"), day: "2026-01-01", pages: 10 });
    expect(pagesPerDay).toBe(8);
  });

  it("leave out books with no page count, and days with no progress", () => {
    const { biggestDay, pagesPerDay } = records([], [logged("Dune", null, ["2026-01-01", 50]), logged("Emma", 100, ["2026-01-02", 0])]);
    expect([biggestDay, pagesPerDay]).toEqual([null, null]);
  });
});

it("has the first of the busiest months, without the reads of only a year", () => {
  const reads = [read("A", null, "2026-01-01", { endedAtPrecision: "YEAR" }), read("B", null, "2026-01-01", { endedAtPrecision: "YEAR" }), read("C", null, "2026-03-01", { endedAtPrecision: "MONTH" }), read("D", null, "2026-05-31")];
  expect(records(reads).busiestMonth).toEqual({ month: 2, books: 1 });
  expect(records(reads.slice(0, 2)).busiestMonth).toBeNull();
});

it("has the most read author, from 2 books on", () => {
  const by = (title: string, ...authors: string[]) => read(title, null, "2026-01-01", { authors });
  expect(records([by("A", "Ann Leckie"), by("B", "Jane Austen", "Ann Leckie")]).author).toEqual({ name: "Ann Leckie", books: 2 });
  expect(records([by("A", "Ann Leckie")]).author).toBeNull();
});
