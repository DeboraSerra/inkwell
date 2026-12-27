// What a change to a reader's book does to their TBR (Phase 11b). A book leaves
// it when it's started, as on the shelf. Pure functions.
import { BookFormat, ReadingStatus, TbrReason } from "@/generated/prisma/enums";
import { isTimeZone } from "@/server/auth/profile.rules";
import type { ReadingState } from "@/types/library.type";
import type { TbrChange, TbrEffect } from "@/types/tbr.type";

const FORMATS = Object.values(BookFormat);

// The formats a book is on the TBR in: none when it's on another list, or isn't
// the reader's. Always in the same order, to compare them.
const tbrFormats = (state: ReadingState | null) =>
  state?.status === ReadingStatus.TO_READ ? FORMATS.filter((format) => state.formats.includes(format)) : [];

const LEFT_FOR: Record<ReadingStatus, TbrReason> = {
  WISHLIST: TbrReason.WISHLIST,
  READING: TbrReason.STARTED,
  FINISHED: TbrReason.FINISHED,
  DNF: TbrReason.STOPPED,
  // On the TBR with no formats, which the status rules never allow.
  TO_READ: TbrReason.WISHLIST,
};

const reasonFor = (before: ReadingState | null, after: ReadingState | null, wasOn: boolean, isOn: boolean) => {
  if (wasOn && isOn) return TbrReason.FORMATS;
  if (wasOn) return after ? LEFT_FOR[after.status] : TbrReason.REMOVED;
  // A wishlist book was never the reader's until now.
  return !before || before.status === ReadingStatus.WISHLIST ? TbrReason.ADDED : TbrReason.BACK;
};

// The row a change needs, or null when it doesn't touch the TBR. `before` is
// null for a new book, and `after` for a removed one.
export function tbrChange(before: ReadingState | null, after: ReadingState | null): TbrChange | null {
  const formatsBefore = tbrFormats(before);
  const formatsAfter = tbrFormats(after);
  if (formatsBefore.join() === formatsAfter.join()) return null;
  return {
    formatsBefore,
    formatsAfter,
    reason: reasonFor(before, after, formatsBefore.length > 0, formatsAfter.length > 0),
  };
}

const effect = (was: boolean, is: boolean) => {
  if (was === is) return 0;
  return is ? 1 : -1;
};

// A book in two formats counts in each, and once in all.
export function tbrEffect({ formatsBefore, formatsAfter }: Pick<TbrChange, "formatsBefore" | "formatsAfter">): TbrEffect {
  const inFormat = (format: BookFormat) => effect(formatsBefore.includes(format), formatsAfter.includes(format));
  return {
    ALL: effect(formatsBefore.length > 0, formatsAfter.length > 0),
    EBOOK: inFormat(BookFormat.EBOOK),
    PHYSICAL: inFormat(BookFormat.PHYSICAL),
    AUDIO: inFormat(BookFormat.AUDIO),
  };
}

// The calendar day somewhere, held as UTC like every other day. In UTC when the
// reader's timezone isn't known, or this server doesn't know it.
export function dayIn(timeZone: string | null, now = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: timeZone && isTimeZone(timeZone) ? timeZone : "UTC",
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const part = (type: "year" | "month" | "day") => Number(parts.find((found) => found.type === type)?.value);
  return new Date(Date.UTC(part("year"), part("month") - 1, part("day")));
}
