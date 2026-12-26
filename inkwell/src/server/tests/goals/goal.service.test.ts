import { beforeEach, describe, expect, it, vi } from "vitest";
import { goalYear } from "@/server/goals/goal.rules";
import { getYearlyGoal, setYearlyGoal } from "@/server/goals/goal.service";
import * as goalModel from "@/server/goals/reading-goal.model";

vi.mock("@/server/goals/reading-goal.model");
const model = vi.mocked(goalModel);
const now = new Date("2026-12-26T10:00:00Z");

beforeEach(() => vi.clearAllMocks());

describe("goal.service", () => {
  it("gets this year's goal, or none", async () => {
    model.findYearlyGoal.mockResolvedValue({ target: 24 });
    await expect(getYearlyGoal("user-1", now)).resolves.toEqual({ year: 2026, target: 24 });
    expect(model.findYearlyGoal).toHaveBeenCalledWith("user-1", goalYear(now));
    model.findYearlyGoal.mockResolvedValue(null);
    await expect(getYearlyGoal("user-1", now)).resolves.toEqual({ year: 2026, target: null });
  });

  it("saves the goal for this year only", async () => {
    await setYearlyGoal("user-1", 30, now);
    expect(model.saveYearlyGoal).toHaveBeenCalledWith("user-1", goalYear(now), 30);
  });
});
