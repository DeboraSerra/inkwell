import { isGoalReached } from "@/server/journal/tracker.rules";
import type { TrackerDay } from "@/types/journal.type";

const dayName = (day: string) => new Date(day).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

export const percentText = (percent: number | null) => {
  if (percent === null) return "not tracked";
  return percent === 0 ? "less than 1%" : `${percent}%`;
};

// "March 5", and with two books or more, how much they add up to.
export const dayTitle = ({ day, percent, books }: TrackerDay) =>
  books.length > 1 && percent !== null ? `${dayName(day)}: ${percentText(percent)} in all` : dayName(day);

export const dayLabel = (tracked: TrackerDay, goal: number | null) =>
  `${dayTitle(tracked)}. ${tracked.books.map(({ title, percent }) => `${title}, ${percentText(percent)}`).join("; ")}${isGoalReached(tracked.percent, goal) ? ". Goal reached" : ""}`;

// What an opened day says about the year's daily goal. Nothing when there's none,
// or when none of the day's progress was tracked.
export function goalText({ percent }: TrackerDay, goal: number | null) {
  if (goal === null || percent === null) return undefined;
  return isGoalReached(percent, goal) ? `Reached the daily goal of ${goal}%` : `Below the daily goal of ${goal}%`;
}

// The day an arrow goes to: up and down through the days with something read, and
// sideways to the nearest one in another month. Undefined for any other key.
export function dayAfterKey(days: readonly TrackerDay[], from: string, key: string): string | undefined {
  const list = days.map(({ day }) => day);
  const index = list.indexOf(from);
  const monthOf = (day: string) => day.slice(0, 7);
  const dateOf = (day: string) => Number(day.slice(8));
  const beside = (others: string[]) => {
    const [first] = others;
    if (!first) return from;
    const distance = (day: string) => Math.abs(dateOf(day) - dateOf(from));
    return others.filter((day) => monthOf(day) === monthOf(first)).reduce((best, day) => (distance(day) < distance(best) ? day : best));
  };
  switch (key) {
    case "ArrowDown":
      return list[index + 1] ?? from;
    case "ArrowUp":
      return list[index - 1] ?? from;
    case "ArrowRight":
      return beside(list.filter((day) => monthOf(day) > monthOf(from)));
    case "ArrowLeft":
      return beside(list.filter((day) => monthOf(day) < monthOf(from)).reverse());
    case "Home":
      return list[0];
    case "End":
      return list.at(-1);
    default:
      return undefined;
  }
}
