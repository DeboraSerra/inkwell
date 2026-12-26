import { z } from "zod";
import type { MonthDates } from "@/types/stats.type";
import { dayText, monthDates } from "./stats.rules";

const FIRST_MONTH = "1900-01";
const DAY_MS = 86_400_000;

const month = z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/);

// A month up to the current one. The reader's day can be ahead of the
// server's, so tomorrow's month counts too.
export function parseMonth(value: unknown, now = new Date()): { dates?: MonthDates; error?: string } {
  const parsed = month.safeParse(value);
  const latest = dayText(new Date(now.getTime() + DAY_MS)).slice(0, 7);
  if (!parsed.success || parsed.data < FIRST_MONTH || parsed.data > latest) return { error: "That month isn't valid." };
  return { dates: monthDates(parsed.data) };
}
