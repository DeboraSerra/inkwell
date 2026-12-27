import type { BookFormat, TbrReason } from "@/generated/prisma/enums";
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
export type TbrEffect = Record<"ALL" | BookFormat, -1 | 0 | 1>;

// What the first count reads: a reader's rows, and the books now on their shelf.
export type RecordedChange = { userBookId: string | null; formatsBefore: BookFormat[]; formatsAfter: BookFormat[] };
export type CountedBook = { userBookId: string | null; formats: BookFormat[] };
