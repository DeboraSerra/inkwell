import { beforeEach, describe, expect, it, vi } from "vitest";
import { goalYear } from "@/server/goals/goal.rules";
import { getOpenGoals, saveGoals, setGoal } from "@/server/goals/goal.service";
import * as goalModel from "@/server/goals/reading-goal.model";

vi.mock("@/server/goals/reading-goal.model");
const tx = vi.hoisted(() => ({ tx: true }));
vi.mock("@/server/db", () => ({ transaction: (fn: (db: unknown) => unknown) => fn(tx) }));
const model = vi.mocked(goalModel);
const none = { year: null, month: null, day: null };

beforeEach(() => vi.clearAllMocks());

describe("goal.service", () => {
  it("gets the goals of each year that can be planned", async () => {
    model.findYearGoals.mockResolvedValueOnce({ ...none, year: 24 }).mockResolvedValueOnce(none);
    await expect(getOpenGoals("user-1", new Date("2026-12-26"))).resolves.toEqual([
      { year: 2026, goals: { ...none, year: 24 } },
      { year: 2027, goals: none },
    ]);
    expect(model.findYearGoals).toHaveBeenCalledWith("user-1", goalYear(2026));
    expect(model.findYearGoals).toHaveBeenCalledWith("user-1", goalYear(2027));
  });

  it("sets one goal", async () => {
    await setGoal("user-1", { kind: "month", year: 2027, target: 3 });
    expect(model.saveGoal).toHaveBeenCalledWith("user-1", "month", goalYear(2027), 3);
  });

  it("saves them all in one transaction, removing the blank ones", async () => {
    await saveGoals("user-1", { year: 2026, goals: { year: 24, month: null, day: 10 } });
    expect(model.saveGoal.mock.calls).toEqual([
      ["user-1", "year", goalYear(2026), 24, tx],
      ["user-1", "day", goalYear(2026), 10, tx],
    ]);
    expect(model.deleteGoal.mock.calls).toEqual([["user-1", "month", goalYear(2026), tx]]);
  });
});
