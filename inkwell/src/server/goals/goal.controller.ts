"use server";

// Server actions for reading goals. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import type { SetGoalResult } from "@/types/goals.type";
import { parseGoal } from "./goal.schema";
import * as goalService from "./goal.service";

// This year's goal: the server knows the year, so it isn't taken from the form.
export async function setYearlyGoal(books: unknown): Promise<SetGoalResult> {
  const user = await requireUser();
  const { target, error } = parseGoal(books);
  if (target === undefined) return { error };
  await goalService.setYearlyGoal(user.id, target);
  revalidatePath("/");
  revalidatePath("/settings");
  return {};
}
