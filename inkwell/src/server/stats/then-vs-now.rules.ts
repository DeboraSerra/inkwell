import { DatePrecision } from "@/generated/prisma/enums";
import { currentYear } from "@/server/goals/goal.rules";
import type { ComparedRead, ComparedReads, ThenVsNow } from "@/types/stats.type";
import { pageTotal } from "./stats.rules";

// A notebook's year against the one before it (Phase 11i4). Pure functions with no I/O.

// The same day a year earlier, or its month's last: 28 February on the 29th.
function dayLastYear(now: Date) {
  const [year, month] = [now.getUTCFullYear() - 1, now.getUTCMonth()];
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(now.getUTCDate(), last)));
}

// `before` is as much of the year before as has gone by of this one, or all of it once this one
// is over, and null before it starts. A read with only a month known is on its first day (the
// user's choice), where it's stored, and one with only a year is only in `whole`.
export function comparedReads<T extends ComparedRead>(reads: readonly T[], year: number, now = new Date()): ComparedReads<T> {
  const endedIn = (wanted: number) => reads.filter(({ endedAt }) => endedAt?.getUTCFullYear() === wanted);
  const whole = endedIn(year - 1);
  const current = currentYear(now);
  if (year < current) return { now: endedIn(year), before: whole, whole };
  if (year > current) return { now: endedIn(year), before: null, whole };
  const until = dayLastYear(now);
  const before = whole.filter(({ endedAt, endedAtPrecision }) => endedAtPrecision !== DatePrecision.YEAR && endedAt !== null && endedAt <= until);
  return { now: endedIn(year), before, whole };
}

// The books and pages of both years. With none in the whole year before there's nothing to
// compare, which is null and not 0, and the same goes for pages when none are known.
export function thenVsNow(reads: ComparedReads<ComparedRead>): ThenVsNow {
  const now = pageTotal(reads.now);
  const before = reads.before && pageTotal(reads.before);
  const whole = pageTotal(reads.whole);
  const hasPages = whole.pages > 0;
  // This year's books may all be missing their pages, which says nothing about how much was read.
  const isUnknown = now.finished > 0 && now.pages === 0;
  return {
    books: { now: now.finished, before: whole.finished > 0 ? (before?.finished ?? null) : null, whole: whole.finished || null },
    pages: { now: isUnknown ? null : now.pages, before: hasPages ? (before?.pages ?? null) : null, whole: whole.pages || null },
    missing: { now: now.missing, whole: whole.missing },
  };
}
