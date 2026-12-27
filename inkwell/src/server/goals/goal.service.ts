import { transaction } from "@/server/db";
import type { GoalKind, GoalsOfYear, YearGoals } from "@/types/goals.type";
import { GOAL_KINDS, goalYear, goalYears } from "./goal.rules";
import * as goalModel from "./reading-goal.model";

// What the reader wants to read in a year. Each year has its own goals, so a
// new one starts without.
export function getYearGoals(userId: string, year: number): Promise<YearGoals> {
  return goalModel.findYearGoals(userId, goalYear(year));
}

// The goals that can be changed: this year's, and the next's once it's open.
export function getOpenGoals(userId: string, now = new Date()): Promise<GoalsOfYear[]> {
  return Promise.all(goalYears(now).map(async (year) => ({ year, goals: await getYearGoals(userId, year) })));
}

export async function setGoal(userId: string, { kind, year, target }: { kind: GoalKind; year: number; target: number }) {
  await goalModel.saveGoal(userId, kind, goalYear(year), target);
}

// All of a year's goals or none. One left blank is removed.
export async function saveGoals(userId: string, { year, goals }: GoalsOfYear) {
  const dates = goalYear(year);
  await transaction(async (tx) => {
    for (const kind of GOAL_KINDS) {
      const target = goals[kind];
      if (target === null) await goalModel.deleteGoal(userId, kind, dates, tx);
      else await goalModel.saveGoal(userId, kind, dates, target, tx);
    }
  });
}
