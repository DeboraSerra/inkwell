import type { BookFormat } from "@/generated/prisma/enums";
import type { HIGHLIGHTS } from "@/server/reviews/review-text.rules";

// A finished read's page among the year's reviews (11.2a): its address and its book.
export type ReviewPage = { id: string; title: string };

// In half stars, from 1 to 10, and in peppers, from 0 for no spice to 5 (11.2b). Null when
// the reader didn't give it.
type Ratings = { rating: number | null; spice: number | null };
// `formats` are those it was read in, as far as it's known (formats-read.rules.ts).
export type RatedRead = ReviewPage & Ratings & { formats: BookFormat[] };
// What the reader says of a read, all saved at once.
export type ReviewAnswers = Ratings & { formatsRead: BookFormat[] };
// What the reader wrote of a read, as the editor's nodes (review-text.schema.ts, 11.2c).
export type HighlightColor = (typeof HIGHLIGHTS)[number];
type TextMark = { type: "bold" | "italic" | "underline" | "strike" } | { type: "highlight"; attrs: { color: HighlightColor } };
export type TextInline = { type: "text"; text: string; marks?: TextMark[] } | { type: "hardBreak" };
type TextItem = { type: "listItem"; content: TextBlock[] };
export type TextBlock =
  | { type: "paragraph"; content?: TextInline[] }
  | { type: "heading"; attrs: { level: 3 }; content?: TextInline[] }
  | { type: "bulletList"; content: TextItem[] }
  | { type: "orderedList"; attrs?: { start: number }; content: TextItem[] };
export type ReviewText = { type: "doc"; content: TextBlock[] };
// Any of those nodes, to go through them all alike.
export type WrittenNode = { type: string; text?: string; content?: readonly WrittenNode[] };
// What's in the editor: its text, how long that is, and whether it was changed.
export type Draft = { text: ReviewText; length: number; isChanged: boolean };
// A read just finished, with the formats its book is owned in.
export type FinishedRead = ReviewPage & { owned: BookFormat[] };
export type SaveReviewResult = { error?: string };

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
  text: ReviewText | null;
};

export type ReadLength = { formats: BookFormat[]; pageCount: number | null; audioMinutes: number | null };

// The questions that help choose a rating, and where an answer leads: another question, or
// a rating in half stars.
export type GuideQuestion = "likedAll" | "reread" | "recommend" | "likedSome" | "stopped";
export type GuideAnswer = GuideQuestion | number;
