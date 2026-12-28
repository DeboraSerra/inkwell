import type { ChallengeKind, ChallengeLook } from "@/generated/prisma/enums";
import type { ListedBook } from "./books.type";

// A finished read of the challenge's year. `bookId` is the library book's.
export type ChallengeRead = { id: string; bookId: string; title: string; coverUrl: string | null };

// A square as stored: `asks` is what it wants, such as a letter.
export type StoredSquare = { place: number; asks: string };

// The same with the read that fills it.
export type ChallengeSquare = StoredSquare & { read: ChallengeRead | null };

// One the reader can start.
export type ChallengeInfo = { kind: ChallengeKind; name: string };

// `place` is where a new one is among the year's, from 1.
export type ChallengeResult = { error?: string; place?: number };

// Books waiting in the TBR that would fill a square.
export type SuggestionsResult = { suggestions?: ListedBook[]; error?: string };

export type Challenge = {
  id: string;
  kind: ChallengeKind;
  look: ChallengeLook;
  squares: ChallengeSquare[];
  filled: number;
};
