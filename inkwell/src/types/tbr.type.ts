import type { BookFormat, TbrReason } from "@/generated/prisma/enums";
import type { PartialDate, ReadDates } from "./dates.type";
import type { ReadingState } from "./library.type";

// A change to what's on the TBR, as TbrEvent stores it. No formats means the
// book isn't on it.
export type TbrChange = { formatsBefore: BookFormat[]; formatsAfter: BookFormat[]; reason: TbrReason };

export type NewTbrEvent = TbrChange & { userBookId: string | null; date: Date };

// A reader's book before and after a change: null before it was added, and once
// it's removed.
export type BookChange = { userBookId: string; before: ReadingState | null; after: ReadingState | null };

// What a change adds to the TBR's number of books (1), takes away (-1) or leaves
// (0): in all, and in each format.
export type TbrEffect = Record<TbrView, -1 | 0 | 1>;

// What a page of the TBR tracker counts: every book, or those in a format.
export type TbrView = "ALL" | BookFormat;

// What the first count reads: a reader's rows, and the books now on their shelf.
export type RecordedChange = { userBookId: string | null; formatsBefore: BookFormat[]; formatsAfter: BookFormat[] };
export type CountedBook = { userBookId: string | null; formats: BookFormat[] };

// When the reader got a book, if known, and when it was added to Inkwell (null
// once it's deleted).
type BookArrival = { acquired: PartialDate | null; addedAt: Date | null };

// A row as the tracker reads it (11c).
export type TrackedTbrRow = TbrChange & BookArrival & { userBookId: string | null; date: Date };

// A book that was read, for the time it was on the TBR with no row to say so (11c3).
export type ReadBook = BookArrival & { userBookId: string; formats: BookFormat[]; reads: ReadDates[] };

// Every change to a reader's TBR by the month it counts in ("2026-12"), or null
// when that can't be known. Months up to `estimatedUntil` are worked out from
// the books' dates. `today` is the reader's month.
export type TbrHistory = { today: string; estimatedUntil: string; changes: { month: string | null; effect: TbrEffect }[] };

// A month of the TBR tracker: how many books it began with, what came and went,
// and how many it ended with. An estimate was worked out from the books' dates.
export type TbrMonth = { initial: number; added: number; removed: number; total: number; isEstimate: boolean };

// A year of it, from January. A month is null when it's still to come, or was
// before the reader's first book.
export type TbrYear = (TbrMonth | null)[];

// A page of the tracker each (11c2).
export type TbrYears = Record<TbrView, TbrYear>;
