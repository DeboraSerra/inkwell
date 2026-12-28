import type { ChallengeKind, ChallengeLook } from "@/generated/prisma/enums";
import type { ListedBook } from "./books.type";
import type { TopicRows } from "./library.type";

// A finished read of the challenge's year. `bookId` is the library book's.
export type ChallengeRead = { id: string; bookId: string; title: string; coverUrl: string | null };

// What decides whether a book fits a square: its title, and the genre and trope it shows.
export type ChallengeBook = { title: string; genre: string | null; trope: string | null };

// A library book as read for the challenges, with its own topics and the catalog's.
export type ChallengeBookRow = {
  genreEdited: boolean;
  genre: { name: string } | null;
  tropeEdited: boolean;
  trope: { name: string } | null;
  book: { title: string } & Pick<TopicRows, "genres" | "tropes">;
};

// The card a square is on: its kind, and its genre, empty for
// all but the tropes.
export type ChallengeCard = { kind: ChallengeKind; genre: string };

// A curated trope with its genres.
export type GenreTropes = { name: string; genres: string[] };

// A genre a trope card can be of: how many of the card's `tropes` a TBR book would fill.
export type TropeGenre = { name: string; covered: number; tropes: number };

// A square as stored: `asks` is what it wants, such as a letter or a trope.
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
  genre: string;
  squares: ChallengeSquare[];
  filled: number;
};
