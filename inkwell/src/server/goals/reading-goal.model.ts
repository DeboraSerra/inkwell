import "server-only";
import { GoalMetric, GoalPeriod } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { GoalYear } from "@/types/goals.type";
import type { Db } from "@/types/server.type";

const yearlyBooks = (userId: string, { startDate, endDate }: GoalYear) => ({
  userId,
  metric: GoalMetric.BOOKS,
  period: GoalPeriod.YEAR,
  startDate,
  endDate,
});

export function findYearlyGoal(userId: string, year: GoalYear, db: Db = prisma) {
  return db.readingGoal.findUnique({
    where: { userId_metric_period_startDate_endDate: yearlyBooks(userId, year) },
    select: { target: true },
  });
}

export function saveYearlyGoal(userId: string, year: GoalYear, target: number, db: Db = prisma) {
  const goal = yearlyBooks(userId, year);
  return db.readingGoal.upsert({
    where: { userId_metric_period_startDate_endDate: goal },
    create: { ...goal, target },
    update: { target },
  });
}
