import type { BookFormat, DatePrecision, ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import type { PROGRESS_MEASURES } from "@/server/journal/progress.rules";

// How the reader says where they are in a book. The position is stored as a
// percentage; only which way they used last is kept with the book.
export type ProgressMeasure = (typeof PROGRESS_MEASURES)[number];

// What the "Track progress" form needs to know about a book. `progress` is
// how far into it they are (0 to 100), null until the current read has some.
export type TrackedBook = {
  id: string;
  title: string;
  formats: BookFormat[];
  pageCount: number | null;
  audioMinutes: number | null;
  // How it was tracked last, or null.
  trackBy: ProgressMeasure | null;
  progress: number | null;
  // The last day it was read ("2026-12-26"), in the current read.
  lastReadOn: string | null;
};

// An update as typed. `total` is the book's length as the form shows it, which
// the reader can correct. A finished book needs no `value`: it's all read.
export type ProgressEntry = { measure: ProgressMeasure; value?: number; total?: number; date: Date; finished?: boolean };

// What the way of tracking depends on.
export type TrackingDetails = Pick<TrackedBook, "formats" | "pageCount" | "audioMinutes" | "trackBy">;

export type SessionPosition = { readThroughId: string | null; date: Date; percent: number; createdAt: Date };

// A day this book was read, and how much of it was read that day (0 to 100).
export type ReadingDay = { date: Date; percent: number };

export type TrackProgressResult = { error?: string; percent?: number };

// A book in a day of the streak log. `logged` is whether it was read that day.
export type LogBook = {
  id: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
  status: ReadingStatus;
  logged: boolean;
};

export type LoadLogBooksResult = { books?: LogBook[]; error?: string };

// The books to add to a day and to take off it, by UserBook id.
export type LogDayChanges = { added: string[]; removed: string[] };

// `moved` is whether a book moved from the TBR to Reading.
export type LogDayResult = { error?: string; moved?: boolean };

// When a finished read ended, as far as it's known.
export type FinishedRead = { endedAt: Date | null; endedAtPrecision: DatePrecision };

// A read as the streak log orders its books by. No outcome means it's still open.
export type LogRead = FinishedRead & {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  outcome: ReadOutcome | null;
};

// A section of the notebook. `isBuilt` once its page exists (11a2).
export type JournalSection = { slug: string; title: string; isBuilt: boolean };

// A page of a year's notebook, in order. The cover and the contents have no
// section, and a long section goes on to pages 2, 3 and so on.
export type JournalPage = {
  section: JournalSection | null;
  isCover: boolean;
  number: number;
  title: string;
  path: string;
};

// Two pages side by side (11a3). The cover stands alone, and the last has no
// right one when they're odd.
type JournalSpread = { left: JournalPage; right?: JournalPage };

// Where the links beside a page go.
type PagesBeside = { previous?: JournalPage; next?: JournalPage };

// The page an address opens, with those beside it, and the spread it's in, with
// the left page of those beside that.
export type OpenedPage = PagesBeside & { page: JournalPage; spread: JournalSpread; besideSpread: PagesBeside };

// /journal/<year>, then a section, then its page's number.
export type JournalRouteProps = Readonly<{ params: Promise<{ year: string; page?: string[] }> }>;

// A year's cover. Null is the ready-made message.
export type NotebookCover = { year: number; message: string | null };

export type SaveCoverResult = { error?: string };
