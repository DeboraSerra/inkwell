import type { BookFormat } from "@/generated/prisma/enums";

// A finished read's page among the year's reviews (11.2a): its address and its book.
export type ReviewPage = { id: string; title: string };

// In half stars, from 1 to 10, and in peppers, from 0 for no spice to 5 (11.2b). Null when
// the reader didn't give it.
type Ratings = { rating: number | null; spice: number | null };
// `formats` are those it was read in, as far as it's known (formats-read.rules.ts).
export type RatedRead = ReviewPage & Ratings & { formats: BookFormat[] };
// What the reader says of a read, all saved at once.
export type ReviewAnswers = Ratings & { formatsRead: BookFormat[] };
// A read just finished, with the formats its book is owned in.
export type FinishedRead = ReviewPage & { owned: BookFormat[] };
export type SaveRatingsResult = { error?: string };

// What's known of a finished read, the reader's own details first. What isn't known is null.
export type Review = RatedRead & {
  authors: string[];
  coverUrl: string | null;
  genre: string | null;
  publishedYear: number | null;
  // "532 pages" or "12 h 30 min".
  length: string | null;
  started: string | null;
  finished: string | null;
};

export type ReadLength = { formats: BookFormat[]; pageCount: number | null; audioMinutes: number | null };

// The questions that help choose a rating, and where an answer leads: another question, or
// a rating in half stars.
export type GuideQuestion = "likedAll" | "reread" | "recommend" | "likedSome" | "stopped";
export type GuideAnswer = GuideQuestion | number;
