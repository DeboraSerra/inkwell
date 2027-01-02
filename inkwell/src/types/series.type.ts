import type { ReadingStatus } from "@/generated/prisma/enums";
import type { ListedBook } from "./books.type";

// A series as the reader writes it (11d1).
export type SeriesDetails = { name: string; bookCount: number };

// A book in one of a series' squares (11d2), as the notebook's year sees it.
// `paint` is "now" for one finished that year and "before" for an earlier one.
// `isInk` is whether the reader has it, and `note` says it all in words.
export type SeriesBook = {
  id: string;
  title: string;
  square: number;
  paint: "now" | "before" | null;
  isInk: boolean;
  note: string;
  // The read its color is from, when its day is known.
  readId?: string;
};

// What decides that: the book's list, and its finished reads.
export type SeriesBookState = { status: ReadingStatus; finished: { id?: string; endedAt: Date | null }[] };

// One tracked in a year's notebook.
export type TrackedSeries = SeriesDetails & { id: string; books: SeriesBook[] };

// Which library book goes in which square.
export type SquareChoice = { square: number; bookId: string };

// One to add: the number of books can be left to the ones chosen.
export type NewSeries = SeriesDetails & { books: SquareChoice[] };

// `field` is the one to correct. `page` is the page of the tracker it's on.
export type SaveSeriesResult = { error?: string; field?: "name" | "bookCount"; page?: number };

export type LoadSeriesLibraryResult = { books?: ListedBook[]; error?: string };

export type BringSeriesResult = { count?: number; error?: string };

export type RemoveSeriesResult = { error?: string };

// What the page's dialog is for.
export type SeriesDialogState = { kind: "add" } | { kind: "edit" | "remove" | "books"; series: TrackedSeries };
