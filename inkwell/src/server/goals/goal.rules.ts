import type { GoalKind, GoalYear } from "@/types/goals.type";

export const GOAL_KINDS = ["year", "month", "day"] as const;

// The goal the dashboard shows, remembered in a cookie: a display preference.
export const GOAL_TAB_COOKIE = "goalTab";

export const goalKind = (value: unknown): GoalKind => GOAL_KINDS.find((kind) => kind === value) ?? "year";

// The day of December from which the next year can be planned.
const NEXT_YEAR_OPENS = 20;

export const currentYear = (now = new Date()) => now.getUTCFullYear();

// The years a goal can be set for: this one, and the next from 20 December.
export function goalYears(now = new Date()): number[] {
  const year = currentYear(now);
  return now.getUTCMonth() === 11 && now.getUTCDate() >= NEXT_YEAR_OPENS ? [year, year + 1] : [year];
}

// A calendar year's first and last days. Dates are UTC calendar dates.
export function goalYear(year: number): GoalYear {
  return { year, startDate: new Date(Date.UTC(year, 0, 1)), endDate: new Date(Date.UTC(year, 11, 31)) };
}

// How far a goal has been met, for drawing it as a circle that starts again past
// the goal: which time around it is, from 1, and how full that one is. Exactly
// on the goal is a full circle, not the start of the next.
export function goalLoop(done: number, target: number) {
  const loop = Math.max(Math.ceil(done / target), 1);
  return { loop, percent: ((done - (loop - 1) * target) / target) * 100 };
}
