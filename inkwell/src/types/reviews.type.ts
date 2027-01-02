import type { BookFormat } from "@/generated/prisma/enums";

// A finished read's page among the year's reviews (11.2a): its address and its book.
export type ReviewPage = { id: string; title: string };

// What's known of a finished read, the reader's own details first. What isn't known is null.
export type Review = ReviewPage & {
  authors: string[];
  coverUrl: string | null;
  genre: string | null;
  publishedYear: number | null;
  // "532 pages" or "12 h 30 min".
  length: string | null;
  formats: BookFormat[];
  started: string | null;
  finished: string | null;
};

export type ReadLength = { formats: BookFormat[]; pageCount: number | null; audioMinutes: number | null };
