import { currentYear } from "@/server/goals/goal.rules";
import type { Compared } from "@/types/stats.type";

// How the charts name the year showing.
export const soFar = (year: number, current = currentYear()) =>
  year === current ? "so far this year" : `in ${year}`;

// After "No books finished": more can still come, except in a past year.
export function notYet(year: number, current = currentYear()) {
  if (year === current) return "this year yet";
  return year < current ? `in ${year}` : `in ${year} yet`;
}

// How a count compares with the year before's (11i4): "4 more than by this day last year",
// or "4 more than in 2024" in a past year's notebook.
export function differenceText({ now, before }: Compared, year: number, current = currentYear()) {
  if (now === null || before === null) return "No data";
  const when = year < current ? `in ${year - 1}` : "by this day last year";
  if (now === before) return `the same as ${when}`;
  return `${Math.abs(now - before).toLocaleString("en-US")} ${now > before ? "more" : "fewer"} than ${when}`;
}
