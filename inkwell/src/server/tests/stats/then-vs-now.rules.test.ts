import { describe, expect, it } from "vitest";
import { comparedReads, thenVsNow } from "@/server/stats/then-vs-now.rules";
import type { ComparedRead } from "@/types/stats.type";

const read = (endedAt: string, fields: Partial<ComparedRead> = {}): ComparedRead => ({
  endedAt: new Date(endedAt),
  endedAtPrecision: "DAY",
  book: { id: endedAt, title: endedAt, coverUrl: null },
  pageCount: 100,
  formats: [],
  genre: null,
  ...fields,
});
const split = (reads: ComparedRead[], year: number, now: string) => {
  const { now: own, before, whole } = comparedReads(reads, year, new Date(now));
  const days = (some: ComparedRead[]) => some.map(({ endedAt }) => endedAt?.toISOString().slice(0, 10));
  return { now: days(own), before: before && days(before), whole: days(whole) };
};

describe("comparedReads", () => {
  it("counts last year up to the same day, that day included", () => {
    const reads = ["2025-03-10", "2025-03-11", "2026-01-05", "2024-12-31"].map((day) => read(day));
    expect(split(reads, 2026, "2026-03-10T20:00:00Z")).toEqual({
      now: ["2026-01-05"],
      before: ["2025-03-10"],
      whole: ["2025-03-10", "2025-03-11"],
    });
  });

  it("counts up to the 28th on 29 February, and up to the 29th from a leap year on", () => {
    expect(split([read("2027-02-28"), read("2027-03-01")], 2028, "2028-02-29").before).toEqual(["2027-02-28"]);
    expect(split([read("2028-02-28"), read("2028-02-29")], 2029, "2029-02-28").before).toEqual(["2028-02-28"]);
  });

  it("compares two whole years in a past notebook", () => {
    const reads = [read("2024-12-31"), read("2024-01-01", { endedAtPrecision: "YEAR" }), read("2025-06-01")];
    expect(split(reads, 2025, "2026-03-10")).toEqual({ now: ["2025-06-01"], before: ["2024-12-31", "2024-01-01"], whole: ["2024-12-31", "2024-01-01"] });
  });

  it("counts a month from its first day, and a year alone only in the whole year", () => {
    const reads = [read("2025-03-01", { endedAtPrecision: "MONTH" }), read("2025-01-01", { endedAtPrecision: "YEAR" })];
    expect(split(reads, 2026, "2026-02-28").before).toEqual([]);
    expect(split(reads, 2026, "2026-03-01").before).toEqual(["2025-03-01"]);
    expect(split(reads, 2026, "2026-12-31").whole).toHaveLength(2);
  });

  it("counts this year's own, however much of their date is known", () => {
    expect(split([read("2026-01-01", { endedAtPrecision: "YEAR" })], 2026, "2026-03-10").now).toHaveLength(1);
  });

  it("has nothing to compare before the year starts", () => {
    expect(split([read("2026-03-01")], 2027, "2026-12-28")).toEqual({ now: [], before: null, whole: ["2026-03-01"] });
  });
});

describe("thenVsNow", () => {
  it("adds up the books and pages of both years, with the books whose pages aren't known", () => {
    const [known, unknown] = [read("2025-01-05"), read("2025-08-05", { pageCount: null })];
    expect(thenVsNow({ now: [read("2026-01-02", { pageCount: 250 })], before: [known], whole: [known, unknown] })).toMatchObject({
      books: { now: 1, before: 1, whole: 2 },
      pages: { now: 250, before: 100, whole: 100 },
      missing: { now: [], before: [] },
    });
  });

  it("is 0 by this day when last year's came later, and null when it had none", () => {
    expect(thenVsNow({ now: [], before: [], whole: [read("2025-08-05")] })).toMatchObject({ books: { now: 0, before: 0, whole: 1 }, pages: { now: 0, before: 0, whole: 100 } });
    expect(thenVsNow({ now: [], before: [], whole: [] })).toMatchObject({ books: { now: 0, before: null, whole: null }, pages: { before: null, whole: null } });
    expect(thenVsNow({ now: [], before: null, whole: [read("2026-08-05")] })).toMatchObject({ books: { now: 0, before: null, whole: 1 } });
  });

  it("has no pages to compare when none are known in either year", () => {
    const unknown = read("2025-01-05", { pageCount: null });
    expect(thenVsNow({ now: [read("2026-01-02")], before: [unknown], whole: [unknown] })).toMatchObject({ books: { before: 1 }, pages: { now: 100, before: null, whole: null } });
    expect(thenVsNow({ now: [unknown], before: [read("2025-01-05")], whole: [read("2025-01-05")] }).pages.now).toBeNull();
  });

  it("lists the books with no page count of the same days it compares", () => {
    const unknown = read("2025-01-05", { pageCount: null });
    expect(thenVsNow({ now: [], before: [read("2025-01-06"), unknown], whole: [unknown] }).missing).toEqual({ now: [], before: [unknown.book] });
  });

  const compare = (now: Partial<ComparedRead>[], before: Partial<ComparedRead>[]) => {
    const [own, last] = [now.map((fields) => read("2026-01-02", fields)), before.map((fields) => read("2025-01-02", fields))];
    return thenVsNow({ now: own, before: last, whole: last });
  };

  it("counts a book with several formats in each, and those with none last", () => {
    expect(compare([{ formats: ["PHYSICAL", "EBOOK"] }, {}], [{ formats: ["PHYSICAL"] }]).formats).toEqual([
      { of: "EBOOK", now: 1, before: 0 },
      { of: "PHYSICAL", now: 1, before: 1 },
      { of: null, now: 1, before: 0 },
    ]);
  });

  it("shows the most read genres of both years together, ties by name, and the rest as other in each", () => {
    const of = (...genres: (string | null)[]) => genres.map((genre) => ({ genre }));
    const { genres } = compare(of("Fantasy", "Fantasy", "Romance", "Horror", null), of("Romance", "Romance", "Mystery", "Mystery", "Classics", "Poetry"));
    expect(genres).toEqual([
      { of: "Romance", now: 1, before: 2 },
      { of: "Fantasy", now: 2, before: 0 },
      { of: "Mystery", now: 0, before: 2 },
      { of: "Classics", now: 0, before: 1 },
      { of: null, now: 2, before: 1 },
    ]);
  });
});
