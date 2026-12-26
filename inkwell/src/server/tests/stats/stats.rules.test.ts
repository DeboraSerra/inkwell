import { describe, expect, it } from "vitest";
import { currentStreak, lastSevenDays, latestStreak, sortByLatestStart } from "@/server/stats/stats.rules";

const book = (id: string, added: string, started: string | null) => ({
  id,
  addedAt: new Date(added),
  startedAt: started ? new Date(started) : null,
});

describe("sortByLatestStart", () => {
  it("puts the most recently started first, then undated ones by newest added", () => {
    const sorted = sortByLatestStart([
      book("old-start", "2026-01-05", "2026-03-01"),
      book("no-start-old", "2025-01-01", null),
      book("new-start", "2024-01-01", "2026-11-01"),
      book("no-start-new", "2026-10-01", null),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual(["new-start", "old-start", "no-start-new", "no-start-old"]);
  });

  it("breaks a tie on the start by newest added, then by id", () => {
    const sorted = sortByLatestStart([
      book("b", "2026-01-01", "2026-05-01"),
      book("c", "2026-02-01", "2026-05-01"),
      book("a", "2026-01-01", "2026-05-01"),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual(["c", "a", "b"]);
  });

  it("doesn't change the list it's given", () => {
    const books = [book("a", "2026-01-01", null), book("b", "2026-02-01", null)];
    sortByLatestStart(books);
    expect(books.map(({ id }) => id)).toEqual(["a", "b"]);
  });
});

describe("the reading streak", () => {
  it.each([
    [[], null, 0],
    [["2026-12-26"], "2026-12-26", 1],
    // Across a month and a year.
    [["2027-01-01", "2026-12-31", "2026-12-30"], "2027-01-01", 3],
    [["2026-12-26", "2026-12-24", "2026-12-23"], "2026-12-26", 1],
  ])("of %j ends on %s and is %i long", (days, lastDay, length) => {
    expect(latestStreak(days)).toMatchObject({ lastDay, length });
  });

  it("goes on through a day not read yet, and ends after one missed", () => {
    const streak = latestStreak(["2026-12-26", "2026-12-25"]);
    expect(["2026-12-26", "2026-12-27", "2026-12-28"].map((today) => currentStreak(streak, today))).toEqual([2, 2, 0]);
    expect(currentStreak(latestStreak([]), "2026-12-26")).toBe(0);
  });

  it("shows the seven days up to today, read or not", () => {
    const week = lastSevenDays(latestStreak(["2026-12-26", "2026-12-24", "2026-12-19"]), "2026-12-26");
    expect(week.map(({ day }) => day.slice(8))).toEqual(["20", "21", "22", "23", "24", "25", "26"]);
    expect(week.filter(({ read }) => read).map(({ day }) => day)).toEqual(["2026-12-24", "2026-12-26"]);
  });
});
