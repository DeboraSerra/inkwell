// The reading tracker (Phase 11e): how much was read on each day of a year. Pure,
// and shared with the page, which draws its key from the same steps.
import { dayText } from "@/server/stats/stats.rules";
import type { GoalMilestone, TrackerBook, TrackerDay } from "@/types/journal.type";
import { readingDays } from "./progress.rules";

// What each shade stands for, from the lightest, as in the user's paper tracker.
export const TRACKER_STEPS = ["<10%", "10–20%", "21–30%", "31–40%", "41–50%", "51–60%", "61–70%", "71–80%", "81–90%", "91–100%"] as const;

// Which of them a day has. More than a whole book is the darkest, and a day read
// with no progress on it the lightest (the user's choice).
export function trackerStep(percent: number | null): number {
  if (percent === null || percent < 10) return 0;
  return Math.min(Math.max(Math.ceil(percent / 10), 2), TRACKER_STEPS.length) - 1;
}

// Whether a day reached the year's daily goal, if there's one. A day with no
// progress tracked can't be told to have.
export const isGoalReached = (percent: number | null, goal: number | null) => goal !== null && percent !== null && percent >= goal;

// Six months of days, on any dates.
const HALF_YEAR = 183;

// What a year's reached goals are celebrated for (11e2): every day of the year, or
// every day of the month it is now, or half a year of days in all. The month comes
// before the half year: it lasts only until the month ends.
export function goalMilestone(days: readonly TrackerDay[], goal: number | null, year: number, today: string): GoalMilestone | null {
  const reached = days.filter(({ percent }) => isGoalReached(percent, goal)).map(({ day }) => day);
  const allDays = Array.from({ length: 12 }, (_, month) => daysInMonth(year, month)).reduce((sum, count) => sum + count, 0);
  if (reached.length >= allDays) return "year";
  const month = today.slice(0, 7);
  const inMonth = reached.filter((day) => day.startsWith(month)).length;
  const isMonthWhole = inMonth === daysInMonth(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1);
  if (isMonthWhole) return "month";
  return reached.length >= HALF_YEAR ? "half" : null;
}

// The days of a year with something read, in order, with their books, the most
// read first. Each book needs its updates from before the year too: a day is
// measured from the one before it.
export function trackerDays(books: readonly TrackerBook[], year: number): TrackerDay[] {
  const days = new Map<string, TrackerDay["books"]>();
  for (const { id, title, sessions } of books) {
    for (const { date, percent } of readingDays(sessions)) {
      if (date.getUTCFullYear() !== year) continue;
      const day = dayText(date);
      days.set(day, [...(days.get(day) ?? []), { id, title, percent }]);
    }
  }
  // Those with no progress go last, after less than 1%.
  const rank = (percent: number | null) => percent ?? -1;
  return [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, on]) => ({
      day,
      percent: on.reduce<number | null>((sum, { percent }) => (percent === null ? sum : (sum ?? 0) + percent), null),
      books: on.sort((a, b) => rank(b.percent) - rank(a.percent) || a.title.localeCompare(b.title)),
    }));
}

// A month's number of days, from 0 for January.
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
