import type { GoalYear } from "@/types/goals.type";

// The calendar year goals are set for. Dates are UTC calendar dates.
export function goalYear(now = new Date()): GoalYear {
  const year = now.getUTCFullYear();
  return { year, startDate: new Date(Date.UTC(year, 0, 1)), endDate: new Date(Date.UTC(year, 11, 31)) };
}

// How far a goal has been met, for drawing it: never past full.
export const goalPercent = (done: number, target: number) => Math.min((done / target) * 100, 100);
