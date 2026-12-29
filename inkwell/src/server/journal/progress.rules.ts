// Reading progress (Phase 9a1): the four ways to say where you are in a book,
// and how much of it was read each day. Pure, so it's unit-tested without a
// database, and shared with the form. Only the percentage is stored; pages and
// times are converted to it and back here.
import { BookFormat } from "@/generated/prisma/enums";
import { wholePercent } from "@/server/stats/stats.rules";
import type { ProgressMeasure, ReadingDay, SessionPosition, TrackedBook, TrackingDetails } from "@/types/journal.type";

export const PROGRESS_MEASURES = ["PAGE", "PERCENT", "TIME_LISTENED", "TIME_LEFT"] as const;

export const isTime = (measure: ProgressMeasure) => measure === "TIME_LISTENED" || measure === "TIME_LEFT";

// Pages for anything with pages, time for an audiobook, a percentage always. A
// book with no format (borrowed, say) could be either, so it gets all four.
export function measuresFor(formats: readonly BookFormat[]): ProgressMeasure[] {
  const audio = formats.length === 0 || formats.includes(BookFormat.AUDIO);
  const pages = formats.length === 0 || formats.some((format) => format !== BookFormat.AUDIO);
  return PROGRESS_MEASURES.filter((measure) => {
    if (isTime(measure)) return audio;
    return measure === "PERCENT" || pages;
  });
}

// What a measure counts out of, or null when the book's length isn't known.
// Percentages need none.
export function totalFor(measure: ProgressMeasure, book: Pick<TrackedBook, "pageCount" | "audioMinutes">) {
  if (measure === "PERCENT") return null;
  return isTime(measure) ? book.audioMinutes : book.pageCount;
}

// The way the book was tracked last, while its formats still allow it. Before
// that, the first that suits it and whose length is known, or a percentage.
export function startingMeasure(book: TrackingDetails): ProgressMeasure {
  const measures = measuresFor(book.formats);
  if (book.trackBy && measures.includes(book.trackBy)) return book.trackBy;
  return measures.find((measure) => totalFor(measure, book)) ?? "PERCENT";
}

export function percentAt(measure: ProgressMeasure, value: number, total: number | null) {
  if (measure === "PERCENT") return value;
  if (!total) return 0;
  const done = measure === "TIME_LEFT" ? total - value : value;
  return (done / total) * 100;
}

// The same place in the book by another measure, so the form can switch
// between them without losing it.
export function positionIn(measure: ProgressMeasure, percent: number, total: number | null) {
  if (measure === "PERCENT") return shownPercent(percent);
  if (!total) return undefined;
  const done = Math.round((percent / 100) * total);
  return measure === "TIME_LEFT" ? total - done : done;
}

// Rounded down, so 100 is only for a book that's really all read.
export const shownPercent = (percent: number) => (percent < 100 ? Math.min(wholePercent(percent), 99) : 100);

// How much was read each day, newest first: where the day ended less where the
// day before it did, within the same read, so a reread starts from zero. Going
// back (a correction) counts as nothing read rather than less. Each read's day
// is rounded down before they're added up, so a total is always the sum of the
// percentages shown (the user's choice), unless another `round` is given.
export function readingDays(sessions: readonly SessionPosition[], round = wholePercent): ReadingDay[] {
  const ordered = [...sessions].sort(
    (a, b) => a.date.getTime() - b.date.getTime() || a.createdAt.getTime() - b.createdAt.getTime(),
  );
  // Each read's place at the end of each of its days.
  const reads = new Map<string | null, Map<number, number>>();
  for (const { readThroughId, date, percent } of ordered) {
    const ends = reads.get(readThroughId) ?? new Map<number, number>();
    reads.set(readThroughId, ends.set(date.getTime(), percent));
  }
  const days = new Map<number, number | null>();
  for (const ends of reads.values()) {
    let before = 0;
    for (const [day, percent] of ends) {
      const sum = days.get(day) ?? null;
      days.set(day, percent > before ? (sum ?? 0) + round(percent - before) : sum);
      before = percent;
    }
  }
  return [...days]
    .sort(([a], [b]) => b - a)
    .map(([day, percent]) => ({ date: new Date(day), percent }));
}
