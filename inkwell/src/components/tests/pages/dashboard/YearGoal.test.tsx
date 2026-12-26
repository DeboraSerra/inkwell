import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { YearGoal, YearGoalSkeleton } from "@/components/pages/dashboard/YearGoal";
import { requireUser } from "@/server/auth/auth.guard";
import { setYearlyGoal } from "@/server/goals/goal.controller";
import { getYearProgress } from "@/server/stats/stats.service";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getYearProgress: vi.fn() }));
vi.mock("@/server/goals/goal.controller", () => ({ setYearlyGoal: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const show = async (fields: { finished?: number; goal?: number | null }) => {
  vi.mocked(getYearProgress).mockResolvedValue({ year: 2026, finished: 11, goal: 24, ...fields });
  return render(await YearGoal({ className: "col-span-5" }));
};
const filled = () => document.querySelector("[stroke-dasharray]")?.getAttribute("stroke-dasharray");

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("YearGoal", () => {
  it("shows the count against the goal, with no form", async () => {
    await show({ finished: 6 });
    expect(getYearProgress).toHaveBeenCalledWith("user-1");
    const section = screen.getByRole("region", { name: "Books read in 2026" });
    expect(section.className).toContain("col-span-5");
    const text = section.textContent;
    expect(text).toContain("6/ 24");
    expect(text).toContain("18 books to go");
    expect(filled()).toBe("25 100");
    expect(screen.queryByRole("textbox")).toBeNull();
    await expectAccessible();
  });

  it.each([24, 30])("celebrates a goal reached (%i)", async (finished) => {
    await show({ finished });
    expect(screen.getByText(String(finished))).toBeTruthy();
    expect(screen.getByText("/ 24")).toBeTruthy();
    expect(screen.getByText("Goal reached!")).toBeTruthy();
    expect(filled()).toBe("100 100");
  });

  it("handles one book, and none yet", async () => {
    const { unmount } = await show({ finished: 0, goal: 1 });
    expect(screen.getByText("/ 1")).toBeTruthy();
    expect(screen.getByText("1 book to go")).toBeTruthy();
    expect(filled()).toBeUndefined();
    unmount();
    await show({ finished: 1, goal: null });
    expect(screen.getByText("book so far")).toBeTruthy();
  });

  it("asks for a goal when there's none, then moves the focus to the count", async () => {
    vi.mocked(setYearlyGoal).mockResolvedValue({});
    await show({ goal: null });
    expect(screen.getByText("books so far")).toBeTruthy();
    expect(filled()).toBeUndefined();
    await expectAccessible();
    await userEvent.type(screen.getByRole("textbox", { name: "Books to read in 2026" }), "24{Enter}");
    await waitFor(() => expect(document.activeElement?.textContent).toContain("11"));
  });

  it("has a skeleton", async () => {
    render(<YearGoalSkeleton className='col-span-5' />);
    expect(screen.getByRole("region", { name: "Books read this year" }).className).toContain("col-span-5");
    await expectAccessible();
  });
});
