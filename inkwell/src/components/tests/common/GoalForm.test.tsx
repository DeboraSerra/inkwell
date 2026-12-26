import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GoalForm } from "@/components/common/GoalForm";
import { toast } from "@/components/ui/toast";
import { setYearlyGoal } from "@/server/goals/goal.controller";
import { expectAccessible } from "../a11y";

vi.mock("@/server/goals/goal.controller", () => ({ setYearlyGoal: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Books to read in 2026" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(setYearlyGoal).mockResolvedValue({});
});

describe("GoalForm", () => {
  it("sets a first goal", async () => {
    const onSaved = vi.fn();
    render(<GoalForm year={2026} goal={null} onSaved={onSaved} />);
    expect(field().value).toBe("");
    await userEvent.type(field(), "24{Enter}");
    expect(setYearlyGoal).toHaveBeenCalledWith("24");
    expect(toast.add).toHaveBeenCalledWith({ description: "Your 2026 goal is saved." });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("changes the goal, keeping what was typed", async () => {
    render(<GoalForm year={2026} goal={24} />);
    expect(field().value).toBe("24");
    await userEvent.clear(field());
    await userEvent.type(field(), "30");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(setYearlyGoal).toHaveBeenCalledWith("30");
    expect(field().value).toBe("30");
  });

  it("says why it wasn't saved, by the field", async () => {
    vi.mocked(setYearlyGoal).mockResolvedValue({ error: "Enter a whole number from 1 to 1000." });
    const onSaved = vi.fn();
    render(<GoalForm year={2026} goal={null} onSaved={onSaved} />);
    await userEvent.click(screen.getByRole("button", { name: "Set goal" }));
    const alert = await screen.findByRole("alert");
    expect(field().getAttribute("aria-describedby")).toBe(alert.id);
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(onSaved).not.toHaveBeenCalled();
    expect(toast.add).not.toHaveBeenCalled();
    await expectAccessible();
  });
});
