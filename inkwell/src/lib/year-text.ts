import { currentYear } from "@/server/goals/goal.rules";

// How the charts name the year showing.
export const soFar = (year: number, current = currentYear()) =>
  year === current ? "so far this year" : `in ${year}`;

// After "No books finished": more can still come, except in a past year.
export function notYet(year: number, current = currentYear()) {
  if (year === current) return "this year yet";
  return year < current ? `in ${year}` : `in ${year} yet`;
}
