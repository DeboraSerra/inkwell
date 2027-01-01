import type { ReactNode } from "react";
import type { BookFormat, DatePrecision } from "@/generated/prisma/enums";
import type { ReadDates } from "./dates.type";
import type { DatedRead } from "./library.type";
import type { YearGoals } from "./goals.type";
import type { SessionPosition, TrackedBook } from "./journal.type";

// A book on the dashboard's "Currently reading": the reader's details over the
// catalog's, with how far into it they are (9a1).
export type ReadingNowBook = TrackedBook & {
  authors: string[];
  coverUrl: string | null;
};

export type CurrentlyReadingList = { books: ReadingNowBook[]; total: number };

// The reader's run of days in a row with something read: when it last was and
// how long it is, whether or not it's still going. `days` has every day read,
// newest first, as "2026-12-26".
export type ReadingStreak = { lastDay: string | null; length: number; days: string[] };

// The books finished in a year and its goals.
export type YearProgress = { year: number; finished: number; goals: YearGoals };

// For this year's monthly and daily goals: the books finished in each month
// ("2026-12") and the percentage read on the latest days ("2026-12-26"), so the
// browser picks the reader's own month and day.
export type RecentProgress = { months: Record<string, number>; days: Record<string, number> };

export type LoadYearResult = { sections?: ReactNode; error?: string };

// A book logged as read on a day of the reading calendar, and whether it was finished on it.
export type CalendarBook = { id: string; title: string; coverUrl: string | null; finished: boolean };

// The days of a month ("2026-12") with a book on them.
export type ReadingMonth = { month: string; days: { day: string; books: CalendarBook[] }[] };

export type LoadMonthResult = { reading?: ReadingMonth; error?: string };

// A month's first and last days.
export type MonthDates = { month: string; from: Date; to: Date };

// A finished read in the books by month. A reread has its own, with the same book `id`.
export type FinishedBook = { readId: string; id: string; title: string; coverUrl: string | null };

// A month ("2026-01") and what was finished in it, in the order it was.
export type FinishedMonth = { month: string; books: FinishedBook[] };

// A book in the list a calendar day or a month opens.
export type ListedBook = { id: string; title: string; coverUrl: string | null; finished?: boolean; readId?: string; times?: number };

// The finished reads by the formats their books are owned in, null for those
// with none. A book with several formats is in each part, but once in `finished`.
export type FormatBreakdown = { finished: number; parts: { format: BookFormat | null; count: number }[] };

// The finished reads by genre, the most read first; null is "Other": the genres
// past the first few, and books with none. `other` lists what it adds up, null
// last for the books with no genre.
export type GenreBreakdown = {
  finished: number;
  parts: { genre: string | null; count: number }[];
  other: (string | null)[];
};

// The authors with 2 or more finished reads, and how many more of them there are.
export type AuthorBreakdown = { authors: { name: string; count: number }[]; more: number };

// The pages of a year's finished reads, and the books with no page count, which
// aren't in the total. `finished` counts the reads.
export type PageTotal = { finished: number; pages: number; missing: ListedBook[] };

// A finished read as the mosaic colors it (11f), and the band of each detail: its
// place in that detail's list, or null when it isn't known.
export type MosaicRead = ReadDates & { pageCount: number | null; genre: string | null };
export type MosaicBands = Record<"month" | "days" | "pages" | "genre", number | null>;

// One of the mosaic's triangles in its key: which side it's on, and its bands.
export type MosaicDetail = {
  detail: keyof MosaicBands;
  title: string;
  side: "left" | "top" | "right" | "bottom";
  bands: { name: string; band: number }[];
};

// A square of the mosaic: a finished read, by its id, with its book and what its
// colors stand for, null when it isn't known. The month is its band.
export type MosaicSquare = {
  id: string;
  bands: MosaicBands;
  book: { id: string; title: string };
  days: number | null;
  pages: number | null;
  genre: string | null;
};

// A year's mosaic, with the genres that have a color of their own.
export type Mosaic = { genres: string[]; squares: MosaicSquare[] };

// The finished reads of a year in each of its twelve months, and those with only the
// year known, which are in none of them.
export type FinishedYear = { year: number; months: number[]; undated: number };

// A year on the shelves by month: a book in each, in its color, with its writing's, and height (a percentage of
// the shelf's). A month that hasn't come has no count. `undated` are those with no month known.
export type YearSpine = { year: number; undated: number; counts: (number | null)[]; color: string; writing: string; height: number };

// What a month, or a whole year, is counted by (11i2), with the books whose pages aren't known.
export type YearCounts = Record<"books" | "pages" | "rereads" | "ebooks" | "audiobooks" | "physical", number> & { missing: ListedBook[] };

// A finished read as it's counted, with all the finished reads of its book, to tell rereads.
export type NumberedRead = DatedRead & {
  endedAtPrecision: DatePrecision;
  book: ListedBook;
  pageCount: number | null;
  formats: BookFormat[];
  finished: DatedRead[];
};

// A year counted by month, with the reads that have only a year apart, or null without any.
export type YearNumbers = { months: YearCounts[]; undated: YearCounts | null; total: YearCounts };

// A book the reader owns, and when they got it, if known, and added it (11i3).
export type OwnedBook = { acquiredAt: Date | null; addedAt: Date; formats: BookFormat[] };

// The books got in a year, and how many are in each format.
export type AddedYear = { year: number; total: number; formats: Record<BookFormat, number> };

// A year's shelf: for each format on it, its books and how many spines they are.
type AddedGroup = { format: BookFormat; count: number; spines: number };
export type AddedShelf = { year: number; total: number; groups: AddedGroup[] };

// A finished read in "Then vs now" (11i4).
export type ComparedRead = {
  endedAt: Date | null;
  endedAtPrecision: DatePrecision;
  book: ListedBook;
  pageCount: number | null;
  formats: BookFormat[];
  genre: string | null;
};

// A year's reads, the year before's up to the same day, or null when this one hasn't started,
// and all of the year before's.
export type ComparedReads<T> = { now: T[]; before: T[] | null; whole: T[] };

// A count in both years, null when there's nothing to compare.
export type Compared = { now: number | null; before: number | null; whole: number | null };

// The finished reads of a format or genre in both years. Null is for books with no
// format, and for the genres not shown on their own.
type ComparedRow<T> = { of: T; now: number; before: number };

// Both years, with the books whose pages aren't known in each.
export type ThenVsNow = {
  books: Compared;
  pages: Compared;
  missing: { now: ListedBook[]; before: ListedBook[] };
  formats: ComparedRow<BookFormat | null>[];
  genres: ComparedRow<string | null>[];
};

// A line of the mirrored bars.
export type ComparedBar = { name: string; now: number; before: number };

// A finished read as the year's records see it (11i8), with the other reads of its book.
export type RecordRead = {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  endedAt: Date | null;
  endedAtPrecision: DatePrecision;
  acquiredAt: Date | null;
  acquiredAtPrecision: DatePrecision;
  book: ListedBook;
  pageCount: number | null;
  authors: string[];
  otherReads: { startedAt: Date | null; endedAt: Date | null }[];
};

// A book with progress logged in the year, and all of it up to the year's end.
export type RecordBook = { book: ListedBook; pageCount: number | null; sessions: SessionPosition[] };

// The year's records, null for those nobody has. The month is from 0.
export type YearRecords = {
  fastest: { book: ListedBook; days: number } | null;
  longest: { book: ListedBook; days: number } | null;
  longestBook: { book: ListedBook; pages: number } | null;
  wait: { book: ListedBook; days: number } | null;
  biggestDay: { book: ListedBook; day: string; pages: number } | null;
  busiestMonth: { month: number; books: number } | null;
  author: { name: string; books: number } | null;
  // On the days with progress logged.
  pagesPerDay: number | null;
};

// A record as it's written on its note.
export type RecordNote = { name: string; value: string; book?: ListedBook; detail?: string };
