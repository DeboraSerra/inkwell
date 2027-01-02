import { getTrackerDays } from "@/server/journal/journal.service";
import { isGoalReached } from "@/server/journal/tracker.rules";
import { getBestStreak, getFinishedByMonth, getYearProgress } from "@/server/stats/stats.service";
import type { GoalsReached } from "@/types/goals.type";

// A year's goals and how they went, for the notebook (F40), from the dashboard's counts and
// the reading tracker's days. Its own file, since those services read the goals.
export async function getGoalsReached(userId: string, year: number): Promise<GoalsReached> {
  const [{ goals, finished }, months, days, bestStreak] = await Promise.all([
    getYearProgress(userId, year),
    getFinishedByMonth(userId, year),
    getTrackerDays(userId, year),
    getBestStreak(userId, year),
  ]);
  const reached = days.filter(({ percent }) => isGoalReached(percent, goals.day));
  return {
    goals,
    finished,
    monthBooks: months.map(({ books }) => books.length),
    monthDays: months.map(({ month }) => reached.filter(({ day }) => day.startsWith(month)).length),
    bestStreak,
  };
}
