import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { YearGoal, YearGoalSkeleton } from "@/components/pages/dashboard/YearGoal";
import { GoalProgress } from "@/components/pages/dashboard/YearGoal/GoalProgress";
import { toast } from "@/components/ui/toast";
import { useToday } from "@/hooks/useToday";
import { requireUser } from "@/server/auth/auth.guard";
import { rememberGoalTab, setGoal } from "@/server/goals/goal.controller";
import { currentYear } from "@/server/goals/goal.rules";
import { getRecentProgress, getYearProgress } from "@/server/stats/stats.service";
import type { YearGoals } from "@/types/goals.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getYearProgress: vi.fn(), getRecentProgress: vi.fn() }));
vi.mock("@/server/goals/goal.controller", () => ({ setGoal: vi.fn(), rememberGoalTab: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/hooks/useToday", () => ({ useToday: vi.fn() }));
const tab = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (tab.value ? { value: tab.value } : undefined) }) }));

const YEAR = currentYear(new Date());
const show = async ({ year = YEAR, finished = 11, goals = {} }: { year?: number; finished?: number; goals?: Partial<YearGoals> }) => {
  vi.mocked(getYearProgress).mockResolvedValue({ year, finished, goals: { year: 24, month: 2, day: 10, ...goals } });
  return render(await YearGoal({ year, className: "col-span-5" }));
};
// The ring's last circle is the loop being filled; the first is what's under it.
const arc = () => [...document.querySelectorAll("[stroke-dasharray]")].at(-1);
const filled = () => arc()?.getAttribute("stroke-dasharray");
const panel = () => screen.getByRole("tabpanel").textContent;

beforeEach(() => {
  vi.clearAllMocks();
  tab.value = undefined;
  vi.mocked(useToday).mockReturnValue(`${YEAR}-12-26`);
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(rememberGoalTab).mockResolvedValue();
  vi.mocked(getRecentProgress).mockResolvedValue({ months: { [`${YEAR}-12`]: 1 }, days: { [`${YEAR}-12-26`]: 15 } });
});

describe("YearGoal this year", () => {
  it("shows the year's count against its goal first, with no form", async () => {
    await show({ finished: 6 });
    expect(getYearProgress).toHaveBeenCalledWith("user-1", YEAR);
    const heading = screen.getByRole("heading", { name: "Reading goals" });
    expect(heading.closest(".col-span-5")).toBeTruthy();
    expect(heading.parentElement?.contains(screen.getByRole("tablist"))).toBe(true);
    expect(panel()).toBe("6/ 2418 books to go this year");
    expect(filled()).toBe("25 100");
    expect(screen.queryByRole("textbox")).toBeNull();
    await expectAccessible();
  });

  it("shows the month's and the day's goals in tabs, remembering the one picked", async () => {
    await show({});
    await userEvent.click(screen.getByRole("tab", { name: "Month" }));
    expect(panel()).toBe("1/ 21 book to go this month");
    expect(rememberGoalTab).toHaveBeenCalledWith("month");
    await userEvent.click(screen.getByRole("tab", { name: "Day" }));
    expect(panel()).toBe("15%/ 10%Goal reached!");
    expect(filled()).toBe("50 100");
    await expectAccessible();
  });

  it("opens on the remembered tab, even if remembering another fails", async () => {
    tab.value = "day";
    vi.mocked(rememberGoalTab).mockRejectedValue(new Error("offline"));
    await show({ goals: { day: 20 } });
    expect(panel()).toBe("15%/ 20%5% to go today");
    await userEvent.click(screen.getByRole("tab", { name: "Year" }));
    expect(panel()).toContain("13 books to go");
  });

  it("counts from nothing on a month and a day without reading", async () => {
    vi.mocked(getRecentProgress).mockResolvedValue({ months: {}, days: {} });
    tab.value = "day";
    await show({});
    expect(panel()).toBe("0%/ 10%10% to go today");
    expect(filled()).toBeUndefined();
    await userEvent.click(screen.getByRole("tab", { name: "Month" }));
    expect(panel()).toBe("0/ 22 books to go this month");
  });

  it.each([
    ["year", `Books to read in ${YEAR}`, "books this year"],
    ["month", `Books to read each month in ${YEAR}`, "book this month"],
    ["day", `Percentage to read each day in ${YEAR}`, "read today"],
  ])("asks for the %s's goal when there's none, then moves the focus to the count", async (kind, label, subtitle) => {
    vi.mocked(setGoal).mockResolvedValue({});
    tab.value = kind;
    await show({ goals: { [kind]: null } });
    expect(panel()).toContain(subtitle);
    expect(filled()).toBeUndefined();
    await expectAccessible();
    await userEvent.type(screen.getByRole("textbox", { name: label }), "24{Enter}");
    expect(setGoal).toHaveBeenCalledWith(kind, YEAR, "24");
    expect(toast.add).toHaveBeenCalledWith({ description: `Your ${YEAR} goal is saved.` });
    await waitFor(() => expect(document.activeElement?.textContent).toContain(subtitle));
  });

  it("says why a goal wasn't saved, by the field", async () => {
    vi.mocked(setGoal).mockResolvedValue({ error: "Enter a whole number from 1 to 1000." });
    await show({ goals: { year: null } });
    await userEvent.click(screen.getByRole("button", { name: "Set goal" }));
    const alert = await screen.findByRole("alert");
    const field = screen.getByRole("textbox");
    expect(field.hasAttribute("data-1p-ignore")).toBe(true);
    expect(field.getAttribute("aria-describedby")).toBe(alert.id);
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(toast.add).not.toHaveBeenCalled();
    await expectAccessible();
  });
});

describe("GoalProgress past the goal", () => {
  it.each([
    [10, "stroke-chart-2", "stroke-muted", "50 100"],
    [20, "stroke-chart-2", "stroke-muted", "100 100"],
    [30, "stroke-primary", "stroke-chart-2", "50 100"],
    [50, "stroke-chart-3", "stroke-primary", "50 100"],
    [75, "stroke-chart-4", "stroke-chart-3", "75 100"],
    [100, "stroke-chart-5", "stroke-chart-4", "100 100"],
    [110, "stroke-chart-2", "stroke-chart-5", "50 100"],
  ])("draws %i of 20 in %s over %s", async (done, color, under, length) => {
    render(<GoalProgress kind='day' year={YEAR} done={done} goal={20} isOpen isThisYear />);
    expect(arc()?.getAttribute("class")).toBe(color);
    expect(document.querySelector("circle")?.getAttribute("class")).toBe(under);
    expect(filled()).toBe(length);
    expect(document.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText(`${done}%`)).toBeTruthy();
    expect(screen.queryByText("Goal reached!") !== null).toBe(done >= 20);
    await expectAccessible();
  });
});

describe("YearGoal in another year", () => {
  it("shows a past year's count against its goal, with no tabs", async () => {
    await show({ year: YEAR - 1 });
    const { textContent } = screen.getByRole("region", { name: `Books read in ${YEAR - 1}` });
    expect(textContent).toContain("11/ 24");
    expect(textContent).toContain("13 books short of the goal");
    expect(screen.queryByRole("tab")).toBeNull();
    expect(getRecentProgress).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it("shows only the count for a past year without a goal", async () => {
    await show({ year: YEAR - 1, finished: 1, goals: { year: null } });
    expect(screen.getByRole("region").textContent).toBe(`Books read in ${YEAR - 1}1book`);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("asks for the next year's goal, and shows it once set", () => {
    const next = { kind: "year", year: YEAR + 1, done: 0, isOpen: true } as const;
    const { rerender } = render(<GoalProgress {...next} goal={null} />);
    expect(screen.getByRole("textbox", { name: `Books to read in ${YEAR + 1}` })).toBeTruthy();
    rerender(<GoalProgress {...next} goal={30} />);
    expect(screen.getByText("30 books to go")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

describe("YearGoalSkeleton", () => {
  it.each([[YEAR, "Reading goals"], [YEAR - 1, `Books read in ${YEAR - 1}`]])("is titled as %i's", async (year, name) => {
    render(<YearGoalSkeleton year={year} current={YEAR} className='col-span-5' />);
    expect(screen.getByRole("region", { name }).className).toContain("col-span-5");
    await expectAccessible();
  });
});
