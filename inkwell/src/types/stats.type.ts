import type { TrackedBook } from "./journal.type";

// A book on the dashboard's "Currently reading": the reader's details over the
// catalog's, with how far into it they are (9a1).
export type ReadingNowBook = TrackedBook & {
  authors: string[];
  coverUrl: string | null;
};

export type CurrentlyReadingList = { books: ReadingNowBook[]; total: number };

// The reader's run of days in a row with something read: when it last was and
// how long it is, whether or not it's still going. `recent` has the latest
// days read, newest first. Days are "2026-12-26".
export type ReadingStreak = { lastDay: string | null; length: number; recent: string[] };
