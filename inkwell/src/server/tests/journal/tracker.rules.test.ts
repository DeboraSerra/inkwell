import { describe, expect, it } from "vitest";
import { daysInMonth, goalMilestone, isGoalReached, TRACKER_STEPS, trackerDays, trackerStep } from "@/server/journal/tracker.rules";
import type { SessionPosition } from "@/types/journal.type";

const at = (day: string, percent: number, readThroughId: string | null = "r1"): SessionPosition => ({
  readThroughId,
  date: new Date(day),
  percent,
  createdAt: new Date(day),
});
const book = (id: string, ...sessions: SessionPosition[]) => ({ id, title: `Title ${id}`, sessions });

describe("trackerStep", () => {
  it.each([
    [null, "<10%"],
    [0, "<10%"],
    [9, "<10%"],
    [10, "10–20%"],
    [20, "10–20%"],
    [21, "21–30%"],
    [50, "41–50%"],
    [51, "51–60%"],
    [90, "81–90%"],
    [91, "91–100%"],
    [100, "91–100%"],
    [240, "91–100%"],
  ])("puts %s in %s", (percent, name) => {
    expect(TRACKER_STEPS[trackerStep(percent)]).toBe(name);
  });
});

describe("trackerDays", () => {
  it("adds up the books of a day, the most read first", () => {
    expect(trackerDays([book("a", at("2026-03-05", 20)), book("b", at("2026-03-05", 30.5))], 2026)).toEqual([
      {
        day: "2026-03-05",
        percent: 50,
        books: [
          { id: "b", title: "Title b", percent: 30 },
          { id: "a", title: "Title a", percent: 20 },
        ],
      },
    ]);
  });

  it("totals the percentages it shows, not the exact ones", () => {
    const [day] = trackerDays([book("a", at("2026-03-05", 20.6)), book("b", at("2026-03-05", 5.5)), book("c", at("2026-03-05", 0))], 2026);
    expect(day.books.map(({ percent }) => percent)).toEqual([20, 5, null]);
    expect(day.percent).toBe(25);
  });

  it("measures the year's first day from the year before, and leaves other years out", () => {
    const days = trackerDays([book("a", at("2025-12-31", 40), at("2026-01-01", 55), at("2027-01-01", 90))], 2026);
    expect(days.map(({ day, percent }) => [day, percent])).toEqual([["2026-01-01", 15]]);
  });

  it("starts a reread from zero", () => {
    const days = trackerDays([book("a", at("2026-01-01", 100), at("2026-02-01", 25, "r2"))], 2026);
    expect(days.map(({ percent }) => percent)).toEqual([100, 25]);
  });

  it("tells a day with no progress, or a correction, from one with very little", () => {
    const days = trackerDays([book("a", at("2026-01-01", 30), at("2026-01-02", 30), at("2026-01-03", 20), at("2026-01-04", 20.4))], 2026);
    expect(days.map(({ percent }) => percent)).toEqual([30, null, null, 0]);
  });

  it("never mixes books whose reads are gone", () => {
    const days = trackerDays([book("a", at("2026-01-01", 60, null)), book("b", at("2026-01-02", 80, null))], 2026);
    expect(days.map(({ percent }) => percent)).toEqual([60, 80]);
  });
});

it("daysInMonth knows leap years", () => {
  expect([daysInMonth(2026, 1), daysInMonth(2028, 1), daysInMonth(2026, 11), daysInMonth(2026, 3)]).toEqual([28, 29, 31, 30]);
});

it.each([
  [20, 20, true],
  [130, 20, true],
  [19, 20, false],
  [0, 1, false],
  // Read, with no progress tracked.
  [null, 1, false],
  [50, null, false],
])("isGoalReached with %s read and a goal of %s is %s", (percent, goal, reached) => {
  expect(isGoalReached(percent, goal)).toBe(reached);
});

describe("goalMilestone", () => {
  // So many days in a row from one, each with 20% read.
  const read = (from: string, count: number, percent = 20) =>
    Array.from({ length: count }, (_, index) => ({ day: new Date(Date.parse(from) + index * 86_400_000).toISOString().slice(0, 10), percent, books: [] }));
  const of = (days: ReturnType<typeof read>, today = "2026-12-28", year = 2026, goal: number | null = 20) => goalMilestone(days, goal, year, today);

  it("is half a year from 183 days on any dates", () => {
    const spread = [...read("2026-01-01", 100), ...read("2026-06-10", 83)];
    expect(of(spread)).toBe("half");
    expect(of(spread.slice(1))).toBeNull();
    expect(of([...spread.slice(1), ...read("2026-11-01", 5, 19)])).toBeNull();
    expect(of(spread, "2026-12-28", 2026, null)).toBeNull();
  });

  it("is the month for every day of the one it is now, before half a year", () => {
    expect(of(read("2026-02-01", 28), "2026-02-28")).toBe("month");
    expect(of(read("2026-01-01", 212), "2026-07-31")).toBe("month");
    expect(of(read("2026-01-01", 212), "2026-08-01")).toBe("half");
    expect(of(read("2026-02-01", 27), "2026-02-27")).toBeNull();
    expect(of(read("2026-02-01", 28), "2026-03-01")).toBeNull();
    expect(of(read("2025-12-01", 31), "2026-12-31", 2025)).toBeNull();
    expect(of(read("2028-02-01", 28), "2028-02-28", 2028)).toBeNull();
  });

  it("is the year for every day of it", () => {
    expect(of(read("2026-01-01", 365))).toBe("year");
    expect(of(read("2026-01-01", 364))).toBe("half");
    expect(of(read("2028-01-01", 365), "2028-12-30", 2028)).toBe("half");
    expect(of(read("2028-01-01", 366), "2028-12-31", 2028)).toBe("year");
  });
});
