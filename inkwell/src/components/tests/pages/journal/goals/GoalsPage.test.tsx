import { cleanup, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { GoalsPage } from "@/components/pages/journal/goals/GoalsPage";
import { useToday } from "@/hooks/useToday";
import type { GoalsReached } from "@/types/goals.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/hooks/useToday", () => ({ useToday: vi.fn() }));

const reached = (changes: Partial<GoalsReached> = {}): GoalsReached => ({
  goals: { year: 24, month: 2, day: 5 },
  finished: 9,
  monthBooks: [3, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  monthDays: [31, 12, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  bestStreak: 21,
  ...changes,
});
const show = (changes?: Partial<GoalsReached>, props: { year?: number; canSet?: boolean; hasTracker?: boolean } = {}) => {
  cleanup();
  render(<GoalsPage year={2026} canSet hasTracker reached={reached(changes)} {...props} />);
};
const goal = (name: string) => screen.getByText(name).closest("section") as HTMLElement;
const lines = (name: string) => within(goal(name)).getAllByRole("listitem").map((month) => month.querySelector(".sr-only")?.textContent);

beforeEach(() => {
  vi.mocked(useToday).mockReturnValue("2026-04-10");
});

it("says how each goal went, with the months to come left empty", async () => {
  show();
  expect(goal("Yearly goal").textContent).toBe("Yearly goal24 books9 finished15 books to go");
  expect(lines("Monthly goal").slice(0, 5)).toEqual(["January: 3 books, goal reached", "February: 1 book", "March: 2 books, goal reached", "April: 0 books", "May: not yet"]);
  expect(goal("Monthly goal").textContent).toContain("Reached in 2 months");
  expect(lines("Daily goal").slice(0, 5)).toEqual(["January: 31 days", "February: 12 days", "March: 1 day", "April: 0 days", "May: not yet"]);
  expect(goal("Daily goal").textContent).toContain("Reached on 44 days");
  // A star for a month read every day.
  expect(goal("Daily goal").querySelectorAll("svg")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "See the days" }).getAttribute("href")).toBe("/journal/2026/reading-tracker");
  expect(screen.getByText("21 days")).toBeTruthy();
  await expectAccessible();
});

it.each([
  [24, "Reached!"],
  [25, "Reached, and 1 book past it!"],
  // Once, however many times over.
  [1050, "Reached, and 1,026 books past it!"],
  [23, "1 book to go"],
])("with %i of 24 books says %s", (finished, text) => {
  show({ finished });
  expect(goal("Yearly goal").textContent).toContain(text);
});

it("has every month of a past year, and none of the next", () => {
  show({}, { year: 2025, canSet: false });
  expect(goal("Yearly goal").textContent).toContain("15 books short of it");
  expect(lines("Monthly goal")).not.toContain("December: not yet");
  show({}, { year: 2027 });
  expect(lines("Monthly goal")[0]).toBe("January: not yet");
});

it("has January only on the year's first day", () => {
  vi.mocked(useToday).mockReturnValue("2026-01-01");
  show();
  expect(lines("Daily goal").filter((line) => line?.endsWith("not yet"))).toHaveLength(11);
});

it("says which goals aren't set, with a link while they can be", async () => {
  show({ goals: { year: null, month: null, day: null }, bestStreak: 0 });
  expect(screen.getAllByRole("link", { name: "Choose one" }).map((link) => link.getAttribute("href"))).toEqual(Array(3).fill("/settings?tab=dashboard"));
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.getByText("No reading streak yet")).toBeTruthy();
  await expectAccessible();
  show({ goals: { year: null, month: 2, day: null } }, { canSet: false });
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getAllByRole("list")).toHaveLength(1);
});

it("has no link to a tracker the journal doesn't have", () => {
  show({}, { hasTracker: false });
  expect(screen.queryByRole("link", { name: "See the days" })).toBeNull();
});
