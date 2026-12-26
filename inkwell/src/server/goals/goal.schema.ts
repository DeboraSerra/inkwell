import { z } from "zod";
import type { GoalKind, GoalsOfYear, SaveGoalsResult } from "@/types/goals.type";
import { GOAL_KINDS, goalYears } from "./goal.rules";

const MAX_GOAL = 1000;
const INVALID = `Enter a whole number from 1 to ${MAX_GOAL}.`;
const INVALID_REQUEST = "Those goals couldn't be read. Reload the page and try again.";

const target = z
  .string()
  .trim()
  .regex(/^\d{1,4}$/)
  .transform(Number)
  .refine((amount) => amount >= 1 && amount <= MAX_GOAL);

const allowedYear = (now: Date) => z.number().refine((year) => goalYears(now).includes(year));

// One goal, from the dashboard.
export function parseGoal(
  kind: unknown,
  year: unknown,
  value: unknown,
  now = new Date(),
): { goal?: { kind: GoalKind; year: number; target: number }; error?: string } {
  const parsedKind = z.enum(GOAL_KINDS).safeParse(kind);
  const parsedYear = allowedYear(now).safeParse(year);
  if (!parsedKind.success || !parsedYear.success) return { error: INVALID_REQUEST };
  const parsed = target.safeParse(value);
  if (!parsed.success) return { error: INVALID };
  return { goal: { kind: parsedKind.data, year: parsedYear.data, target: parsed.data } };
}

const text = z.string().max(20);
const goalsInput = z.object({ year: text, month: text, day: text });

// All of a year's goals, from settings. A field left blank means no goal.
export function parseGoals(
  year: unknown,
  value: unknown,
  now = new Date(),
): SaveGoalsResult & { parsed?: GoalsOfYear } {
  const parsedYear = allowedYear(now).safeParse(year);
  const input = goalsInput.safeParse(value);
  if (!parsedYear.success || !input.success) return { error: INVALID_REQUEST };
  const errors: SaveGoalsResult["errors"] = {};
  const read = (kind: GoalKind) => {
    if (!input.data[kind].trim()) return null;
    const parsed = target.safeParse(input.data[kind]);
    if (parsed.success) return parsed.data;
    errors[kind] = INVALID;
    return null;
  };
  const goals = { year: read("year"), month: read("month"), day: read("day") };
  return Object.keys(errors).length ? { errors } : { parsed: { year: parsedYear.data, goals } };
}
