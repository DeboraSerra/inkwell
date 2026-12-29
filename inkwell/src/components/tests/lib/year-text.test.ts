import { describe, expect, it } from "vitest";
import { differenceText, notYet, soFar } from "@/lib/year-text";

describe("year-text", () => {
  it.each([
    [2026, "so far this year", "this year yet"],
    [2025, "in 2025", "in 2025"],
    [2027, "in 2027", "in 2027 yet"],
  ])("names %i", (year, so, not) => {
    expect(soFar(year, 2026)).toBe(so);
    expect(notYet(year, 2026)).toBe(not);
  });
});

describe("differenceText", () => {
  const text = (now: number | null, before: number | null, year = 2026) => differenceText({ now, before, whole: before }, year, 2026);

  it("says how many more or fewer, or that they're the same", () => {
    expect(text(9, 5)).toBe("4 more than by this day last year");
    expect(text(5, 1505)).toBe("1,500 fewer than by this day last year");
    expect(text(5, 5)).toBe("the same as by this day last year");
    expect(text(0, 0)).toBe("the same as by this day last year");
  });

  it("names the year before in a past notebook", () => {
    expect(text(9, 5, 2025)).toBe("4 more than in 2024");
    expect(text(5, 5, 2025)).toBe("the same as in 2024");
  });

  it("says when there's nothing to compare", () => {
    expect(text(9, null)).toBe("No data");
    expect(text(null, 9)).toBe("No data");
  });
});
