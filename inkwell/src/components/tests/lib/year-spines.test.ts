import { describe, expect, it } from "vitest";
import { comparedYears, perBook, yearSpines } from "@/lib/year-spines";

const finished = (year: number, count = 1) => ({ year, months: Array.from({ length: 12 }, () => count), undated: 1 });
const YEARS = [2026, 2025, 2024, 2022, 2021, 2020].map((year) => finished(year));

describe("comparedYears", () => {
  const compared = (years: number[], own: number) => comparedYears([...years.map((year) => finished(year)), { ...finished(2010, 0), undated: 0 }], own).map(({ year }) => year);

  it("has the notebook's year and the four before it with a finished book, never later ones", () => {
    expect(compared([2020, 2021, 2022, 2024, 2025, 2026, 2027], 2026)).toEqual([2026, 2025, 2024, 2022, 2021]);
    expect(compared([2027, 2026, 2025], 2026)).toEqual([2026, 2025]);
  });

  it("has a year whose books have no month", () => {
    expect(comparedYears([finished(2026), finished(2025, 0)], 2026).map(({ year }) => year)).toEqual([2026, 2025]);
  });

  it("still has only four others when the notebook's has no books", () => {
    expect(compared([2025, 2024, 2023, 2022, 2021], 2026)).toEqual([2025, 2024, 2023, 2022]);
  });
});

describe("yearSpines", () => {
  it("has each year in its own color, which the others keep when one is off", () => {
    const all = yearSpines(YEARS, 2026, [], "2027-01-01");
    expect(all.map(({ year }) => year)).toEqual([2026, 2025, 2024, 2022, 2021]);
    expect(new Set(all.map(({ color }) => color)).size).toBe(5);
    expect(yearSpines(YEARS, 2026, [2025, 2022], "2027-01-01")).toEqual([all[0], all[2], all[4]]);
  });

  it("stops this year at the reader's month, and no other", () => {
    const [own, before] = yearSpines(YEARS, 2026, [], "2026-03-01");
    expect(own.counts).toEqual([1, 1, 1, ...Array.from({ length: 9 }, () => null)]);
    expect(before.counts).not.toContain(null);
  });
});

describe("perBook", () => {
  const spine = (year: number, ...counts: number[]) => ({ year, counts, undated: 0, color: "", writing: "", height: 100 });

  it("is as much as fits in the fullest months and keeps the thickest book to its limit", () => {
    expect(perBook([spine(2026, 5, 1, 0), spine(2025, 3, 0, 9)], "1rem", "3rem", "5px")).toBe("min(5px, (3rem - 1rem) / 8, (100% - 2 * 1rem) / 6, (100% - 1 * 1rem) / 8)");
  });

  it("is the most with one book a month, or none", () => {
    expect(perBook([spine(2026, 1, 0)], "1rem", "3rem", "5px")).toBe("min(5px)");
  });
});
