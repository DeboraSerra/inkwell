// What a change to a reader's book does to their TBR (Phase 11b). A book leaves
// it when it's started, as on the shelf. Pure functions.
import { BookFormat, DatePrecision, ReadingStatus, TbrReason } from "@/generated/prisma/enums";
import type { PartialDate } from "@/types/dates.type";
import type { ReadingState } from "@/types/library.type";
import type { CountedBook, ReadBook, RecordedChange, TbrChange, TbrEffect, TbrHistory, TbrMonth, TbrView, TbrYear, TrackedTbrRow } from "@/types/tbr.type";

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

const NO_EFFECT: TbrEffect = { ALL: 0, EBOOK: 0, PHYSICAL: 0, AUDIO: 0 };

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

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

// A year alone says neither the month nor the day.
const knownDate = (date: PartialDate | null | undefined) =>
  date && date.precision !== DatePrecision.YEAR ? date.date : null;

// The month each row counts in: a new book's is the one the reader got it in
// (their choice, 11c), when it's known. That can't be before the book was last
// on the TBR, nor after it left or after today, or a month's total would be of
// books that weren't there; then it's the month it was added to Inkwell. A book
// counted when the recording began came earlier, by the same dates; with
// neither (it's deleted), its month is unknown.
function countedMonths(rows: readonly TrackedTbrRow[], today: string): (string | null)[] {
  const own = rows.map(({ date }) => earlierMonth(monthOf(date), today));
  const rowsOf = Map.groupBy(rows.keys(), (index) => rows[index].userBookId);
  return rows.map(({ userBookId, reason, acquired, addedAt }, index) => {
    const known = knownDate(acquired);
    const got = known && monthOf(known);
    if (reason === TbrReason.COUNTED) {
      if (got && got <= own[index]) return got;
      return addedAt && earlierMonth(monthOf(addedAt), own[index]);
    }
    if (reason !== TbrReason.ADDED || !got) return own[index];
    const same = rowsOf.get(userBookId) ?? [];
    const place = same.indexOf(index);
    const earliest = place > 0 ? own[same[place - 1]] : got;
    const latest = place + 1 < same.length ? own[same[place + 1]] : today;
    return got >= earliest && got <= latest ? got : own[index];
  });
}

// What each row did, and the month it counts in. A format added to a book already on the
// TBR counts from when the book came, as it's mostly noted later than it was got: so a
// month starts with every book of a format the reader had by then. One the book had
// before, since it came, counts when it's back, or it would be there twice.
function countedChanges(rows: readonly TrackedTbrRow[], today: string): TbrHistory["changes"] {
  const months = countedMonths(rows, today);
  const stays = new Map<string | null, { month: string | null; had: Set<BookFormat> }>();
  return rows.flatMap((row, index) => {
    const { userBookId, formatsBefore, formatsAfter } = row;
    const own = { month: months[index], effect: tbrEffect(row) };
    const stay = stays.get(userBookId);
    if (formatsBefore.length === 0) stays.set(userBookId, { month: months[index], had: new Set(formatsAfter) });
    if (!stay || row.reason !== TbrReason.FORMATS) return [own];
    const isNew = (format: BookFormat) => !formatsBefore.includes(format) && !stay.had.has(format);
    const late = formatsAfter.filter(isNew);
    for (const format of late) stay.had.add(format);
    return [
      // As if it had them all along.
      ...late.map((format) => ({ month: stay.month, effect: { ...NO_EFFECT, [format]: 1 } as TbrEffect })),
      { ...own, effect: tbrEffect({ formatsBefore: [...formatsBefore, ...late], formatsAfter }) },
    ];
  });
}

// The day a book was first read, as far as is known: the end stands in for a
// missing start.
const firstRead = ({ reads }: ReadBook) =>
  reads
    .flatMap(({ started, ended }) => knownDate(started) ?? knownDate(ended) ?? [])
    .map(dayOf)
    .sort((a, b) => a.localeCompare(b))
    .at(0);

// The books that were on the TBR and read with no row to say so, because it was
// before the recording, or they were added already read. Each came when the
// reader got it and left when they started it, if that was later.
function unrecordedStays(rows: readonly TrackedTbrRow[], books: readonly ReadBook[], now: Date) {
  const firstRows = new Map<string | null, TrackedTbrRow>();
  for (const row of rows) if (!firstRows.has(row.userBookId)) firstRows.set(row.userBookId, row);
  return books.flatMap((book) => {
    const first = firstRows.get(book.userBookId);
    // Any other first row already says when the book came, or will once counted.
    if (first && first.reason !== TbrReason.BACK) return [];
    const came = knownDate(book.acquired) ?? book.addedAt;
    const read = firstRead(book);
    if (!came || !read || read <= dayOf(came) || read > dayOf(first?.date ?? now)) return [];
    return [
      { month: monthOf(came), effect: tbrEffect({ formatsBefore: [], formatsAfter: book.formats }) },
      { month: read.slice(0, 7), effect: tbrEffect({ formatsBefore: book.formats, formatsAfter: [] }) },
    ];
  });
}

// Everything that came to and left a reader's TBR. `rows` are all of theirs,
// oldest first. The month the recording began is an estimate too when books were
// counted in it: what happened earlier that month wasn't recorded.
export function tbrHistory(rows: readonly TrackedTbrRow[], books: readonly ReadBook[], now: Date): TbrHistory {
  const today = monthOf(now);
  const began = rows.at(0)?.date ?? null;
  const wasCounted = rows.some(({ reason }) => reason === TbrReason.COUNTED);
  const lastEstimate = began && !wasCounted ? new Date(Date.UTC(began.getUTCFullYear(), began.getUTCMonth() - 1)) : began;
  return {
    today,
    estimatedUntil: monthOf(lastEstimate ?? now),
    changes: [...countedChanges(rows, today), ...unrecordedStays(rows, books, now)],
  };
}

// A year of the TBR tracker. Books that came in an unknown month are there from
// the start. In a format's view, a book that gained or lost that format came or
// went too (countedChanges says when).
export function tbrYear({ today, estimatedUntil, changes }: TbrHistory, year: number, view: TbrView = "ALL"): TbrYear {
  const first = changes.reduce((earliest, { month }) => (month ? earlierMonth(earliest, month) : earliest), today);
  let total = 0;
  const inYear = new Map<string, { added: number; removed: number }>();
  for (const { month, effect } of changes) {
    const change = effect[view];
    if (!month || month < `${year}-01`) {
      total += change;
      continue;
    }
    const counts = inYear.get(month) ?? { added: 0, removed: 0 };
    if (change > 0) counts.added++;
    if (change < 0) counts.removed++;
    inYear.set(month, counts);
  }
  return Array.from({ length: 12 }, (_, index): TbrMonth | null => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    if (changes.length === 0 || month < first || month > today) return null;
    const { added, removed } = inYear.get(month) ?? { added: 0, removed: 0 };
    const initial = total;
    total += added - removed;
    return { initial, added, removed, total, isEstimate: month <= estimatedUntil };
  });
}

// Whether any book was on the TBR in a year.
export const hasTbr = (months: TbrYear) => months.some((month) => month && month.initial + month.added + month.removed + month.total > 0);
