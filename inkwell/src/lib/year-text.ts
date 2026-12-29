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

// How a count compares with the year before's (11i5): "4 books more", or null when there's
// nothing to compare.
export function differenceText({ now, before }: Compared, unit: "book" | "page") {
  if (now === null || before === null) return null;
  if (now === before) return `as many ${unit}s`;
  const difference = Math.abs(now - before);
  return `${difference.toLocaleString("en-US")} ${unit}${difference === 1 ? "" : "s"} ${now > before ? "more" : "fewer"}`;
}
