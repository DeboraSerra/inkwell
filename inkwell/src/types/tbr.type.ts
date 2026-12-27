import type { BookFormat, TbrReason } from "@/generated/prisma/enums";
import type { PartialDate } from "./dates.type";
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

// A row as the tracker reads it (11c), with when the reader got the book, if known.
export type TrackedTbrRow = TbrChange & { userBookId: string | null; date: Date; acquired: PartialDate | null };

// A month of the TBR tracker: how many books it began with, what came and went,
// and how many it ended with.
export type TbrMonth = { initial: number; added: number; removed: number; total: number };

// A year of it, from January. A month is null when it's still to come, or was
// before the recording began, in `began` ("2026-12", or null with no rows yet).
// `isCurrent` is whether the reader is in that year, so its last month isn't over.
export type TbrYear = { began: string | null; isCurrent: boolean; months: (TbrMonth | null)[] };

// A page of the tracker each (11c2).
export type TbrYears = Record<TbrView, TbrYear>;
