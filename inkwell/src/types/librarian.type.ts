import type { BookFormat, LengthCategory } from "@/generated/prisma/enums";
import type { usePick } from "@/components/pages/librarian/use-pick";
import type { BookDetails } from "./books.type";

// The book the Librarian picked, with what helps the reader decide.
export type PickedBook = Pick<
  BookDetails,
  "id" | "title" | "authors" | "coverUrl" | "formats" | "genre" | "trope" | "pageCount" | "audioMinutes" | "lengthCategory"
>;

// `startedOver` when every book had been picked, so they all count again. No
// book when the TBR is empty.
// `missed` are the answers the book doesn't meet, when it's only the closest.
export type LibrarianPick = { book?: PickedBook; startedOver?: boolean; missed?: LibrarianQuestion[] };

export type PickBookResult = LibrarianPick & { error?: string };

export type BookPick = ReturnType<typeof usePick>;

export type Mood = "COZY" | "FUNNY" | "ROMANTIC" | "DARK" | "MAGICAL" | "EMOTIONAL";
export type LengthChoice = "FAST" | "MEDIUM" | "LONG";
export type SeriesChoice = "SERIES" | "STANDALONE";

// What the reader is in the mood for (9g2). "Any" is undefined.
export type LibrarianAnswers = {
  mood?: Mood;
  genre?: string;
  trope?: string;
  length?: LengthChoice;
  format?: BookFormat;
  series?: SeriesChoice;
};
export type LibrarianQuestion = keyof LibrarianAnswers;

// A TBR book as the questions see it, with the genre, trope and tags it shows.
export type TbrBook = {
  id: string;
  title: string;
  authors: string[];
  genre: string | null;
  trope: string | null;
  tags: string[];
  lengthCategory: LengthCategory | null;
  formats: BookFormat[];
};

// The answers a book meets, by question. No title or id, so the page can have
// the whole TBR's and offer only what still leaves a match.
export type BookTraits = {
  mood: Mood[];
  genre: string[];
  trope: string[];
  length: LengthChoice[];
  format: BookFormat[];
  series: SeriesChoice[];
};

// `left` is how many books meet the answers before it.
export type AskedQuestion = { id: LibrarianQuestion; options: string[]; left: number };
