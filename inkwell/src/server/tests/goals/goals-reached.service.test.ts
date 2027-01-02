import { expect, it, vi } from "vitest";
import { getGoalsReached } from "@/server/goals/goals-reached.service";
import { getTrackerDays } from "@/server/journal/journal.service";
import { getBestStreak, getFinishedByMonth, getYearProgress } from "@/server/stats/stats.service";

vi.mock("@/server/journal/journal.service", () => ({ getTrackerDays: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getBestStreak: vi.fn(), getFinishedByMonth: vi.fn(), getYearProgress: vi.fn() }));

const day = (date: string, percent: number | null) => ({ day: date, percent, books: [] });
const months = Array.from({ length: 12 }, (_, index) => ({
  month: `2026-${String(index + 1).padStart(2, "0")}`,
  books: index === 2 ? [{ readId: "r", id: "b", title: "Emma", coverUrl: null }] : [],
}));
const only = (counts: Record<number, number>) => Array.from({ length: 12 }, (_, month) => counts[month] ?? 0);

it("counts the books of each month, and its days that reached the daily goal", async () => {
  vi.mocked(getYearProgress).mockResolvedValue({ year: 2026, finished: 3, goals: { year: 24, month: 2, day: 10 } });
  vi.mocked(getFinishedByMonth).mockResolvedValue(months);
  vi.mocked(getTrackerDays).mockResolvedValue([day("2026-01-31", 10), day("2026-02-01", 9.9), day("2026-02-02", null), day("2026-12-31", 120)]);
  vi.mocked(getBestStreak).mockResolvedValue(4);
  await expect(getGoalsReached("user-1", 2026)).resolves.toEqual({
    goals: { year: 24, month: 2, day: 10 },
    finished: 3,
    monthBooks: only({ 2: 1 }),
    monthDays: only({ 0: 1, 11: 1 }),
    bestStreak: 4,
  });
  for (const read of [getYearProgress, getFinishedByMonth, getTrackerDays, getBestStreak]) expect(read).toHaveBeenCalledWith("user-1", 2026);
});

it("has no day that reached a goal without one", async () => {
  vi.mocked(getYearProgress).mockResolvedValue({ year: 2026, finished: 0, goals: { year: null, month: null, day: null } });
  vi.mocked(getTrackerDays).mockResolvedValue([day("2026-01-31", 100)]);
  expect((await getGoalsReached("user-1", 2026)).monthDays).toEqual(only({}));
});
