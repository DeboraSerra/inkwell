import { DatePrecision } from "@/generated/prisma/enums";
import { isAfter } from "@/server/library/partial-date.rules";
import type { FinishedRead } from "@/types/journal.type";

// Which of a book's finished reads a day belongs to: the first that ended on it
// or later. One with no end date takes any day the others don't. None when the
// book was finished before that day, which can't be logged then.
export function finishedReadOn<T extends FinishedRead>(reads: readonly T[], date: Date): T | undefined {
  const day = { date, precision: DatePrecision.DAY };
  const ended = reads
    .flatMap((read) => (read.endedAt ? [{ read, end: { date: read.endedAt, precision: read.endedAtPrecision } }] : []))
    .filter(({ end }) => !isAfter(day, end))
    .sort((a, b) => a.end.date.getTime() - b.end.date.getTime());
  return ended.at(0)?.read ?? reads.find(({ endedAt }) => !endedAt);
}
