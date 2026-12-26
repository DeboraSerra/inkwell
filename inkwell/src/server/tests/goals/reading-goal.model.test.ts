import { describe, expect, it, vi } from "vitest";
import { goalYear } from "@/server/goals/goal.rules";

const readingGoal = vi.hoisted(() => ({ findUnique: vi.fn(), upsert: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { readingGoal } }));

const model = await import("@/server/goals/reading-goal.model");
const year = goalYear(new Date("2026-12-26"));
const goal = {
  userId: "user-1",
  metric: "BOOKS",
  period: "YEAR",
  startDate: new Date("2026-01-01"),
  endDate: new Date("2026-12-31"),
};
const where = { userId_metric_period_startDate_endDate: goal };

describe("reading-goal.model", () => {
  it("finds only this reader's goal for the year", async () => {
    await model.findYearlyGoal("user-1", year);
    expect(readingGoal.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where }));
  });

  it("keeps one goal per reader and year", async () => {
    await model.saveYearlyGoal("user-1", year, 24);
    expect(readingGoal.upsert).toHaveBeenCalledWith({ where, create: { ...goal, target: 24 }, update: { target: 24 } });
  });
});
