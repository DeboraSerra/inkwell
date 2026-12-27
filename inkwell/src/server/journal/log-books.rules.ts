import { DatePrecision, ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import { isAfter } from "@/server/library/partial-date.rules";
import type { LogRead } from "@/types/journal.type";
import { finishedReadOn } from "./finished-read.rules";

// Whether a book was being read on a day: from the read's start to its end, both
// included, or on with no end while it's open. With only one of the dates known,
// only that day counts. A date known by its month or year covers all of it.
export function readCovers({ startedAt, startedAtPrecision, endedAt, endedAtPrecision, outcome }: LogRead, date: Date) {
  const first = startedAt ?? endedAt;
  if (!first || date < first) return false;
  if (!endedAt && outcome === null) return true;
  const last = endedAt
    ? { date: endedAt, precision: endedAtPrecision }
    : { date: first, precision: startedAtPrecision };
  return !isAfter({ date, precision: DatePrecision.DAY }, last);
}

// The read a day of this book would be saved to: the current one, or the finished
// one it falls in. None for the TBR, where logging a day starts a new read.
// `reads` are newest first.
export function readToLog<T extends LogRead>(status: ReadingStatus, reads: readonly T[], date: Date): T | undefined {
  if (status === ReadingStatus.READING) return reads.find(({ outcome }) => outcome === null);
  if (status !== ReadingStatus.FINISHED) return undefined;
  return finishedReadOn(
    reads.filter(({ outcome }) => outcome === ReadOutcome.FINISHED),
    date,
  );
}
