import { describe, expect, it } from "vitest";
import { goalPercent, goalYear } from "@/server/goals/goal.rules";

describe("goalYear", () => {
  it.each(["2026-01-01T00:00:00Z", "2026-12-31T23:59:59Z"])("is the whole calendar year around %s", (now) => {
    expect(goalYear(new Date(now))).toEqual({
      year: 2026,
      startDate: new Date("2026-01-01T00:00:00Z"),
      endDate: new Date("2026-12-31T00:00:00Z"),
    });
  });
});

describe("goalPercent", () => {
  it.each([
    [0, 24, 0],
    [6, 24, 25],
    [24, 24, 100],
    [30, 24, 100],
  ])("%i of %i is %i%%", (done, target, percent) => {
    expect(goalPercent(done, target)).toBe(percent);
  });
});
