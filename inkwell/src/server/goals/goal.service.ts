import { goalYear } from "./goal.rules";
import * as goalModel from "./reading-goal.model";

// How many books the reader wants to finish this year, or null when they
// haven't said. Each year has its own goal, so a new one starts without.
export async function getYearlyGoal(userId: string, now = new Date()) {
  const year = goalYear(now);
  const goal = await goalModel.findYearlyGoal(userId, year);
  return { year: year.year, target: goal?.target ?? null };
}

export async function setYearlyGoal(userId: string, target: number, now = new Date()) {
  await goalModel.saveYearlyGoal(userId, goalYear(now), target);
}
