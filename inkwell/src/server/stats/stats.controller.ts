"use server";

// Server actions for the dashboard, which only read. Everything exported here
// is a public endpoint, so each one authenticates and validates its own input.
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import type { LoadMonthResult } from "@/types/stats.type";
import { parseMonth } from "./stats.schema";
import * as statsService from "./stats.service";

export async function loadReadingMonth(month: unknown): Promise<LoadMonthResult> {
  const user = await requireUser();
  const { dates, error } = parseMonth(month, readerDay(user));
  if (!dates) return { error };
  return { reading: await statsService.getReadingMonth(user.id, dates) };
}
