import { beforeEach, describe, expect, it, vi } from "vitest";
import { goalYear } from "@/server/goals/goal.rules";

const readingGoal = vi.hoisted(() => ({ findMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { readingGoal } }));

const model = await import("@/server/goals/reading-goal.model");
const year = goalYear(2026);
const dates = { startDate: new Date("2026-01-01"), endDate: new Date("2026-12-31") };

beforeEach(() => vi.clearAllMocks());

describe("reading-goal.model", () => {
  it("finds only this reader's goals for the year", async () => {
    readingGoal.findMany.mockResolvedValue([{ period: "DAY", target: 10 }, { period: "YEAR", target: 24 }]);
    await expect(model.findYearGoals("user-1", year)).resolves.toEqual({ year: 24, month: null, day: 10 });
    expect(readingGoal.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-1", ...dates } }));
  });

  it("lists the years this reader has goals for", async () => {
    readingGoal.findMany.mockResolvedValue([{ startDate: new Date("2026-01-01") }, { startDate: new Date("2027-01-01") }]);
    await expect(model.listGoalYears("user-1")).resolves.toEqual([2026, 2027]);
    expect(readingGoal.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-1" }, distinct: ["startDate"] }));
  });

  it.each([
    ["year", { metric: "BOOKS", period: "YEAR" }],
    ["month", { metric: "BOOKS", period: "MONTH" }],
    ["day", { metric: "PERCENT", period: "DAY" }],
  ] as const)("keeps one %s goal per reader and year", async (kind, columns) => {
    const goal = { userId: "user-1", ...columns, ...dates };
    await model.saveGoal("user-1", kind, year, 24);
    expect(readingGoal.upsert).toHaveBeenCalledWith({
      where: { userId_metric_period_startDate_endDate: goal },
      create: { ...goal, target: 24 },
      update: { target: 24 },
    });
    await model.deleteGoal("user-1", kind, year);
    expect(readingGoal.deleteMany).toHaveBeenCalledWith({ where: goal });
  });
});
