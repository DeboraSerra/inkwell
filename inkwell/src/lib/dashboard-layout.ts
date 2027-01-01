import type { DashboardLayout, DashboardSection } from "@/types/dashboard.type";

// The short sections, in the order they fill a place left empty.
const SHORT: DashboardSection[] = ["formats", "genres", "authors"];

// Places the shown sections so none leaves a gap: goals beside "Currently
// reading"; the challenges in the row under both (asked by the user); the calendar,
// with the pages over it, beside the months; the rest in pairs. When one of those is hidden, short sections take its place.
export function dashboardLayout(shown: readonly DashboardSection[]): DashboardLayout {
  const has = (section: DashboardSection) => shown.includes(section);
  const only = (...sections: DashboardSection[]) => sections.filter(has);
  const short = only(...SHORT);
  const beside = has("goals") ? "goals" : short.shift();

  const right = only("pages", "calendar");
  const left = only("months");
  if (has("calendar") && has("months")) {
    // As tall as the pages and the calendar together.
    left.push(...short.splice(0, 1));
  } else if (has("calendar")) {
    left.push(...short.splice(0, 2));
  } else if (has("months")) {
    right.push(...short.splice(0, 2 - right.length));
  }

  // The pages alone are too short to stand beside the months.
  const monthsBelow = has("months") && right.length === 1 && right[0] === "pages";
  if (monthsBelow) left.pop();

  // The last of an odd number has the row to itself.
  const rest = short.map((section, place) => ({ section, isWide: place === short.length - 1 && place % 2 === 0 }));
  if (monthsBelow) rest.unshift({ section: "months", isWide: true });
  return { beside, under: has("challenges") ? "challenges" : undefined, right, left, rest };
}
