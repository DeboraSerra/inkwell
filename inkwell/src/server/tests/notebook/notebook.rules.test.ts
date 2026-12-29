import { expect, it } from "vitest";
import { ClosedYearError, hiddenSections, requireOpenYear } from "@/server/notebook/notebook.rules";

const now = new Date("2026-12-28");
const unused = { series: false, challenges: false };

it("leaves series and challenges out of past years that never used them", () => {
  expect(hiddenSections(2025, unused, now)).toEqual(["series", "challenges"]);
  expect(hiddenSections(2025, { series: true, challenges: false }, now)).toEqual(["challenges"]);
  expect(hiddenSections(2025, { series: true, challenges: true }, now)).toEqual([]);
});

it("always has them this year and the next", () => {
  expect(hiddenSections(2026, unused, now)).toEqual([]);
  expect(hiddenSections(2027, unused, now)).toEqual([]);
});

it("closes a year once it's over", () => {
  expect(() => requireOpenYear(2026, now)).not.toThrow();
  expect(() => requireOpenYear(2026, new Date("2027-01-01"))).toThrow(ClosedYearError);
});
