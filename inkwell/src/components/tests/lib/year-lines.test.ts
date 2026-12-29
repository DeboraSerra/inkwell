import { describe, expect, it } from "vitest";
import { drawnYears, firstPlaces, spreadLabels, togglePlace, yearLines } from "@/lib/year-lines";

const finished = (year: number, count = 1) => ({ year, months: Array.from({ length: 12 }, () => count), undated: 1 });
const YEARS = [2026, 2025, 2024, 2022, 2021, 2020].map((year) => finished(year));

it("only draws years with a book in a month", () => {
  expect(drawnYears([finished(2026), finished(2025, 0)]).map(({ year }) => year)).toEqual([2026]);
});

describe("firstPlaces", () => {
  it("starts with up to three years before the notebook's, the latest ones with books", () => {
    expect(firstPlaces(YEARS, 2026)).toEqual([2025, 2024, 2022, null]);
    expect(firstPlaces(YEARS, 2021)).toEqual([2020, null, null, null]);
    expect(firstPlaces([], 2026)).toEqual([null, null, null, null]);
  });
});

describe("togglePlace", () => {
  it("turns a year on in the first free place, and off without moving the others", () => {
    expect(togglePlace([2025, 2024, null, null], 2021)).toEqual([2025, 2024, 2021, null]);
    expect(togglePlace([2025, 2024, 2022, null], 2025)).toEqual([null, 2024, 2022, null]);
  });

  it("changes nothing with five years on", () => {
    expect(togglePlace([2025, 2024, 2022, 2021], 2020)).toEqual([2025, 2024, 2022, 2021]);
  });
});

describe("yearLines", () => {
  it("draws the notebook's year last, solid, and each other with its own dash and color", () => {
    const lines = yearLines(YEARS, 2026, [2025, 2024, 2022, 2021], "2027-01-01");
    expect(lines.map(({ year }) => year)).toEqual([2025, 2024, 2022, 2021, 2026]);
    expect(new Set(lines.map(({ dash }) => dash)).size).toBe(5);
    expect(new Set(lines.map(({ color }) => color)).size).toBe(5);
    expect(lines[4].dash).toBeUndefined();
  });

  it("stops this year at the reader's month, and no other", () => {
    const [before, own] = yearLines(YEARS, 2026, [2025, null, null, null], "2026-03-01");
    expect(own.counts).toEqual([1, 1, 1, ...Array.from({ length: 9 }, () => null)]);
    expect(before.counts).not.toContain(null);
  });
});

describe("spreadLabels", () => {
  it("leaves those apart where they are", () => {
    expect(spreadLabels([50, 10], 15, 100)).toEqual([50, 10]);
  });

  it("keeps close ones apart, and above the bottom", () => {
    expect(spreadLabels([20, 20, 25], 15, 100)).toEqual([20, 35, 50]);
    expect(spreadLabels([100, 100, 90], 15, 100)).toEqual([85, 100, 70]);
  });
});
