// The reading tracker (Phase 11e): how much was read on each day of a year. Pure,
// and shared with the page, which draws its key from the same steps.
import { dayText, wholePercent } from "@/server/stats/stats.rules";
import type { TrackerBook, TrackerDay } from "@/types/journal.type";
import { readingDays } from "./progress.rules";

// What each shade stands for, from the lightest, as in the user's paper tracker.
export const TRACKER_STEPS = ["<10%", "10–20%", "21–30%", "31–40%", "41–50%", "51–60%", "61–70%", "71–80%", "81–90%", "91–100%"] as const;

// Which of them a day has. More than a whole book is the darkest, and a day read
// with no progress on it the lightest (the user's choice).
export function trackerStep(percent: number | null): number {
  if (percent === null || percent < 10) return 0;
  return Math.min(Math.max(Math.ceil(percent / 10), 2), TRACKER_STEPS.length) - 1;
}

// The days of a year with something read, in order, with their books, the most
// read first. Each book needs its updates from before the year too: a day is
// measured from the one before it.
export function trackerDays(books: readonly TrackerBook[], year: number): TrackerDay[] {
  const days = new Map<string, { id: string; title: string; exact: number }[]>();
  for (const { id, title, sessions } of books) {
    for (const { date, percent } of readingDays(sessions)) {
      if (date.getUTCFullYear() !== year) continue;
      const day = dayText(date);
      days.set(day, [...(days.get(day) ?? []), { id, title, exact: percent }]);
    }
  }
  const whole = (exact: number) => (exact > 0 ? wholePercent(exact) : null);
  return [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, on]) => ({
      day,
      percent: whole(on.reduce((sum, { exact }) => sum + exact, 0)),
      books: on
        .sort((a, b) => b.exact - a.exact || a.title.localeCompare(b.title))
        .map(({ id, title, exact }) => ({ id, title, percent: whole(exact) })),
    }));
}

// A month's number of days, from 0 for January.
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
