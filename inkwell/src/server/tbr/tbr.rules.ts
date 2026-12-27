// What a change to a reader's book does to their TBR (Phase 11b). A book leaves
// it when it's started, as on the shelf. Pure functions.
import { BookFormat, ReadingStatus, TbrReason } from "@/generated/prisma/enums";
import { isTimeZone } from "@/server/auth/profile.rules";
import type { ReadingState } from "@/types/library.type";
import type { CountedBook, RecordedChange, TbrChange, TbrEffect } from "@/types/tbr.type";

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

// The books that were on the TBR before the recording began, in the formats
// they had then, which need a "counted" row. The rows of a book make a chain:
// whatever it's on the TBR as, now or before a change, an earlier row must have
// put it there. What no row did was there from the start. Once counted, those
// rows complete the chains, so counting again finds nothing.
export function uncountedBooks(rows: readonly RecordedChange[], shelf: readonly (ReadingState & { id: string })[]): CountedBook[] {
  const keyOf = (userBookId: string | null, formats: readonly BookFormat[]) => `${userBookId ?? ""}|${formats.join()}`;
  const arrivals = new Map<string, number>();
  for (const { userBookId, formatsAfter } of rows) {
    const key = keyOf(userBookId, formatsAfter);
    arrivals.set(key, (arrivals.get(key) ?? 0) + 1);
  }
  const present = [
    ...rows.map(({ userBookId, formatsBefore }) => ({ userBookId, formats: formatsBefore })),
    ...shelf.map((book) => ({ userBookId: book.id, formats: tbrFormats(book) })),
  ];
  return present.filter(({ userBookId, formats }) => {
    if (formats.length === 0) return false;
    const key = keyOf(userBookId, formats);
    const left = arrivals.get(key) ?? 0;
    arrivals.set(key, left - 1);
    return left <= 0;
  });
}

// The TBR's numbers after these rows, in all and in each format.
export function tbrTotals(rows: readonly Pick<TbrChange, "formatsBefore" | "formatsAfter">[]) {
  const totals = { ALL: 0, EBOOK: 0, PHYSICAL: 0, AUDIO: 0 };
  for (const row of rows) {
    const effects = tbrEffect(row);
    totals.ALL += effects.ALL;
    for (const format of FORMATS) totals[format] += effects[format];
  }
  return totals;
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
