import { z } from "zod";

const MAX_GOAL = 1000;
const INVALID = `Enter a whole number from 1 to ${MAX_GOAL}.`;

const target = z
  .string()
  .trim()
  .regex(/^\d{1,4}$/)
  .transform(Number)
  .refine((books) => books >= 1 && books <= MAX_GOAL);

export function parseGoal(value: unknown): { target?: number; error?: string } {
  const parsed = target.safeParse(value);
  return parsed.success ? { target: parsed.data } : { error: INVALID };
}
