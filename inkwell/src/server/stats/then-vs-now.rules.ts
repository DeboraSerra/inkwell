import { BookFormat, DatePrecision } from "@/generated/prisma/enums";
import { currentYear } from "@/server/goals/goal.rules";
import type { ComparedRead, ComparedReads, PageTotal, ThenVsNow } from "@/types/stats.type";
import { genreBreakdown, pageTotal } from "./stats.rules";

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

// The formats either year has, always in this order, and last the books with none. A book with
// several counts in each.
function comparedFormats(now: readonly ComparedRead[], before: readonly ComparedRead[]) {
  const has = (format: BookFormat | null) => (read: ComparedRead) => (format ? read.formats.includes(format) : read.formats.length === 0);
  return [BookFormat.EBOOK, BookFormat.PHYSICAL, BookFormat.AUDIO, null]
    .map((format) => ({ of: format, now: now.filter(has(format)).length, before: before.filter(has(format)).length }))
    .filter((row) => row.now + row.before > 0);
}

// The most read genres of the two years together, and the rest under null, as on the dashboard.
function comparedGenres(now: readonly ComparedRead[], before: readonly ComparedRead[]) {
  const { parts } = genreBreakdown([...now, ...before].map(({ genre }) => genre));
  const shown = parts.flatMap(({ genre }) => genre ?? []);
  const count = (reads: readonly ComparedRead[], of: string | null) =>
    reads.filter(({ genre }) => (of ? genre === of : !genre || !shown.includes(genre))).length;
  return parts.map(({ genre }) => ({ of: genre, now: count(now, genre), before: count(before, genre) }));
}

// With no books in the whole year before there's nothing to compare, which is null and not 0,
// and the same goes for pages when none are known.
export function thenVsNow(reads: ComparedReads<ComparedRead>): ThenVsNow {
  const now = pageTotal(reads.now);
  const before = reads.before && pageTotal(reads.before);
  const whole = pageTotal(reads.whole);
  // Books that are all missing their pages say nothing about how much was read.
  const known = (total: PageTotal | null) => (total && (total.pages > 0 || total.finished === 0) ? total.pages : null);
  return {
    books: { now: now.finished, before: whole.finished > 0 ? (before?.finished ?? null) : null, whole: whole.finished || null },
    pages: { now: known(now), before: whole.pages > 0 ? known(before) : null, whole: whole.pages || null },
    missing: { now: now.missing, before: before?.missing ?? [] },
    formats: comparedFormats(reads.now, reads.before ?? []),
    genres: comparedGenres(reads.now, reads.before ?? []),
  };
}
