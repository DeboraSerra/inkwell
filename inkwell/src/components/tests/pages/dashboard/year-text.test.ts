import { describe, expect, it } from "vitest";
import { notYet, soFar } from "@/components/pages/dashboard/year-text";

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
