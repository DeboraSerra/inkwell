import { describe, expect, it } from "vitest";
import { finishedYears } from "@/server/library/finished-years.rules";

const book = (...days: (string | null)[]) => ({ readThroughs: days.map((day) => ({ endedAt: day ? new Date(day) : null })) });

describe("finishedYears", () => {
  it("has each year once, newest first, a reread's too", () => {
    expect(finishedYears([book("2024-05-01"), book("2026-01-01", "2024-12-31"), book("2025-03-01", null)])).toEqual([2026, 2025, 2024]);
  });

  it("ends with the books that have no finish date, or no finished read", () => {
    expect(finishedYears([book(null), book("2025-03-01")])).toEqual([2025, "none"]);
    expect(finishedYears([book()])).toEqual(["none"]);
  });

  it("is empty with nothing finished", () => {
    expect(finishedYears([])).toEqual([]);
  });
});
