import { describe, expect, it } from "vitest";
import { currentYear, goalKind, goalLoop, goalYear, goalYears } from "@/server/goals/goal.rules";

describe("goalYear", () => {
  it("is the whole calendar year", () => {
    expect(goalYear(2026)).toEqual({
      year: 2026,
      startDate: new Date("2026-01-01T00:00:00Z"),
      endDate: new Date("2026-12-31T00:00:00Z"),
    });
  });
});

describe("currentYear", () => {
  it.each(["2026-01-01T00:00:00Z", "2026-12-31T23:59:59Z"])("is 2026 at %s", (now) => {
    expect(currentYear(new Date(now))).toBe(2026);
  });
});

describe("goalYears", () => {
  it.each([
    ["2026-01-20T00:00:00Z", [2026]],
    ["2026-11-30T00:00:00Z", [2026]],
    ["2026-12-19T23:59:59Z", [2026]],
    ["2026-12-20T00:00:00Z", [2026, 2027]],
    ["2026-12-31T23:59:59Z", [2026, 2027]],
  ])("at %s is %j", (now, years) => {
    expect(goalYears(new Date(now))).toEqual(years);
  });
});

describe("goalKind", () => {
  it.each([["month", "month"], ["day", "day"], ["week", "year"], [undefined, "year"]])("reads %j as %s", (value, kind) => {
    expect(goalKind(value)).toBe(kind);
  });
});

describe("goalLoop", () => {
  it.each([
    [0, 24, 1, 0],
    [6, 24, 1, 25],
    [24, 24, 1, 100],
    [30, 24, 2, 25],
    [48, 24, 2, 100],
    [75, 20, 4, 75],
    [11, 1, 11, 100],
  ])("%i of %i is loop %i, %i%% full", (done, target, loop, percent) => {
    expect(goalLoop(done, target)).toEqual({ loop, percent });
  });
});
