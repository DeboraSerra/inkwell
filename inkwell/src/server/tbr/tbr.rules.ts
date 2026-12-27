// What a change to a reader's book does to their TBR (Phase 11b). A book leaves
// it when it's started, as on the shelf. Pure functions.
import { BookFormat, DatePrecision, ReadingStatus, TbrReason } from "@/generated/prisma/enums";
import { isTimeZone } from "@/server/auth/profile.rules";
import type { ReadingState } from "@/types/library.type";
import type { CountedBook, RecordedChange, TbrChange, TbrEffect, TbrMonth, TbrView, TbrYear, TrackedTbrRow } from "@/types/tbr.type";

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

const monthOf = (date: Date) => date.toISOString().slice(0, 7);

const earlierMonth = (a: string, b: string) => (a.localeCompare(b) < 0 ? a : b);

// The month each row counts in: a new book's is the one the reader got it in
// (their choice, 11c), when it's known. That can't be before the book was last
// on the TBR, nor after it left or after today, or a month's total would be of
// books that weren't there; then it's the month it was added to Inkwell.
function countedMonths(rows: readonly TrackedTbrRow[], today: string): string[] {
  const own = rows.map(({ date }) => earlierMonth(monthOf(date), today));
  const rowsOf = Map.groupBy(rows.keys(), (index) => rows[index].userBookId);
  return rows.map(({ userBookId, reason, acquired }, index) => {
    if (reason !== TbrReason.ADDED || !acquired || acquired.precision === DatePrecision.YEAR) return own[index];
    const same = rowsOf.get(userBookId) ?? [];
    const place = same.indexOf(index);
    const got = monthOf(acquired.date);
    const earliest = place > 0 ? own[same[place - 1]] : got;
    const latest = place + 1 < same.length ? own[same[place + 1]] : today;
    return got >= earliest && got <= latest ? got : own[index];
  });
}

// A year of the TBR tracker. `rows` are all of the reader's, oldest first. What
// was there when the recording began, or was got before that month, is part of
// the first month's initial number and never "added". In a format's view, a book
// that gained or lost that format came or went too.
export function tbrYear(rows: readonly TrackedTbrRow[], year: number, now: Date, view: TbrView = "ALL"): TbrYear {
  const today = monthOf(now);
  const isCurrent = now.getUTCFullYear() === year;
  const first = rows.at(0);
  if (!first) return { began: null, isCurrent, months: Array.from({ length: 12 }, () => null) };
  const began = earlierMonth(monthOf(first.date), today);
  const counted = countedMonths(rows, today);

  let total = 0;
  const changes = new Map<string, { added: number; removed: number }>();
  for (const [index, row] of rows.entries()) {
    const change = tbrEffect(row)[view];
    const month = counted[index];
    if (row.reason === TbrReason.COUNTED || month < began || month < `${year}-01`) {
      total += change;
      continue;
    }
    const inMonth = changes.get(month) ?? { added: 0, removed: 0 };
    if (change > 0) inMonth.added++;
    if (change < 0) inMonth.removed++;
    changes.set(month, inMonth);
  }
  const months = Array.from({ length: 12 }, (_, index): TbrMonth | null => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    if (month < began || month > today) return null;
    const { added, removed } = changes.get(month) ?? { added: 0, removed: 0 };
    const initial = total;
    total += added - removed;
    return { initial, added, removed, total };
  });
  return { began, isCurrent, months };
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
