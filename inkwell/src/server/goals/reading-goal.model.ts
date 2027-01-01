import "server-only";
import { GoalMetric, GoalPeriod } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { GoalKind, GoalYear, YearGoals } from "@/types/goals.type";
import type { Db } from "@/types/server.type";

// Each kind's columns. The monthly and daily goals are for a year too: its dates
// say which.
const KINDS = {
  year: { metric: GoalMetric.BOOKS, period: GoalPeriod.YEAR },
  month: { metric: GoalMetric.BOOKS, period: GoalPeriod.MONTH },
  day: { metric: GoalMetric.PERCENT, period: GoalPeriod.DAY },
};

const goalOf = (userId: string, kind: GoalKind, { startDate, endDate }: GoalYear) => ({
  userId,
  ...KINDS[kind],
  startDate,
  endDate,
});

// A year's goals, at most one of each kind.
export async function findYearGoals(userId: string, { startDate, endDate }: GoalYear, db: Db = prisma): Promise<YearGoals> {
  const rows = await db.readingGoal.findMany({
    where: { userId, startDate, endDate },
    select: { period: true, target: true },
  });
  const target = (kind: GoalKind) => rows.find(({ period }) => period === KINDS[kind].period)?.target ?? null;
  return { year: target("year"), month: target("month"), day: target("day") };
}

// The years with a goal of any kind.
export async function listGoalYears(userId: string, db: Db = prisma): Promise<number[]> {
  const rows = await db.readingGoal.findMany({ where: { userId }, select: { startDate: true }, distinct: ["startDate"] });
  return rows.map(({ startDate }) => startDate.getUTCFullYear());
}

export function saveGoal(userId: string, kind: GoalKind, year: GoalYear, target: number, db: Db = prisma) {
  const goal = goalOf(userId, kind, year);
  return db.readingGoal.upsert({
    where: { userId_metric_period_startDate_endDate: goal },
    create: { ...goal, target },
    update: { target },
  });
}

export function deleteGoal(userId: string, kind: GoalKind, year: GoalYear, db: Db = prisma) {
  return db.readingGoal.deleteMany({ where: goalOf(userId, kind, year) });
}
