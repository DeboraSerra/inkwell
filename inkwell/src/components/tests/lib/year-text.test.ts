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
  const text = (now: number | null, before: number | null, unit: "book" | "page" = "book") => differenceText({ now, before, whole: before }, unit);

  it("says how many more or fewer, or that they're as many", () => {
    expect(text(9, 5)).toBe("4 books more");
    expect(text(5, 6)).toBe("1 book fewer");
    expect(text(5, 1505, "page")).toBe("1,500 pages fewer");
    expect(text(0, 0)).toBe("as many books");
  });

  it("says nothing when there's nothing to compare", () => {
    expect(text(9, null)).toBeNull();
    expect(text(null, 9)).toBeNull();
  });
});
