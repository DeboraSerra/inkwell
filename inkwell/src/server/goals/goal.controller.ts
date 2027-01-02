"use server";

// Server actions for reading goals. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import type { SaveGoalsResult, SetGoalResult } from "@/types/goals.type";
import { GOAL_TAB_COOKIE, goalKind } from "./goal.rules";
import { parseGoal, parseGoals } from "./goal.schema";
import * as goalService from "./goal.service";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function refreshGoals() {
  revalidatePath("/");
  revalidatePath("/settings");
}

// One goal, from the dashboard.
export async function setGoal(kind: unknown, year: unknown, value: unknown): Promise<SetGoalResult> {
  const user = await requireUser();
  const { goal, error } = parseGoal(kind, year, value, readerDay(user));
  if (!goal) return { error };
  await goalService.setGoal(user.id, goal);
  refreshGoals();
  return {};
}

// All of a year's goals, from settings.
export async function saveGoals(year: unknown, value: unknown): Promise<SaveGoalsResult> {
  const user = await requireUser();
  const { parsed, ...problem } = parseGoals(year, value, readerDay(user));
  if (!parsed) return problem;
  await goalService.saveGoals(user.id, parsed);
  refreshGoals();
  return {};
}

// Remembers which goal the dashboard shows on this browser.
export async function rememberGoalTab(kind: unknown): Promise<void> {
  await requireUser();
  (await cookies()).set(GOAL_TAB_COOKIE, goalKind(kind), {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
