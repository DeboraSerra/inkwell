import { expect, it } from "vitest";
import { ClosedYearError, hiddenSections, requireOpenYear } from "@/server/notebook/notebook.rules";

const now = new Date("2026-12-28");
const unused = { tbr: false, series: false, "reading-tracker": false, challenges: false, matrix: false, graveyard: false };

it("leaves out of past years what they never used", () => {
  expect(hiddenSections(2025, unused, now)).toEqual(Object.keys(unused));
  expect(hiddenSections(2025, { ...unused, tbr: true }, now)).toEqual(["series", "reading-tracker", "challenges", "matrix", "graveyard"]);
});

it("misses only the matrix this year and the next, until it has books to compare", () => {
  for (const year of [2026, 2027]) {
    expect(hiddenSections(year, unused, now)).toEqual(["matrix"]);
    expect(hiddenSections(year, { ...unused, matrix: true }, now)).toEqual([]);
  }
});

it("closes a year once it's over", () => {
  expect(() => requireOpenYear(2026, now)).not.toThrow();
  expect(() => requireOpenYear(2026, new Date("2027-01-01"))).toThrow(ClosedYearError);
});
