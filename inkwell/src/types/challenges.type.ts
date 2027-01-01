import type { BingoShape, BookFormat, ChallengeFormat, ChallengeKind, ChallengeLook, DatePrecision, LengthCategory } from "@/generated/prisma/enums";
import type { ReactNode } from "react";
import type { ListedBook } from "./books.type";
import type { PartialDate } from "./dates.type";
import type { TopicRows } from "./library.type";

// A finished read of the challenge's year. `bookId` is the library book's.
export type ChallengeRead = { id: string; bookId: string; title: string; coverUrl: string | null; ended?: PartialDate };

// What decides whether a book fits a square: its title, the genre, trope and tags it
// shows, and for the bingo what else is known of it. `daysOwned` is how long it waited
// before it was read, or until now. `read` is null for one waiting in the TBR.
export type ChallengeBook = {
  title: string;
  genre: string | null;
  trope: string | null;
  tags: string[];
  length: LengthCategory | null;
  formats: BookFormat[];
  authors: string[];
  daysOwned: number | null;
  isReread: boolean;
  read: { days: number | null } | null;
};

// When a read started and ended, as far as it's known.
export type ChallengeReadDates = {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  endedAt: Date | null;
  endedAtPrecision: DatePrecision;
};

// A library book as read for the challenges, with its own topics and the catalog's.
export type ChallengeBookRow = {
  genreEdited: boolean;
  genre: { name: string } | null;
  tropeEdited: boolean;
  trope: { name: string } | null;
  tagsEdited: boolean;
  tags: string[];
  authors: string[];
  formats: BookFormat[];
  acquiredAt: Date | null;
  acquiredAtPrecision: DatePrecision;
  book: { title: string; authors: string[]; lengthCategory: LengthCategory | null } & TopicRows;
  // Its finished reads.
  readThroughs: { id: string; endedAt: Date | null }[];
};

// A prompt of the bingo's list, and the books that fill its square.
export type BingoPrompt = { asks: string; fits: (book: ChallengeBook) => boolean };

// A new bingo card before it's started: its prompts, and what marks its filled squares.
export type BingoDeal = { prompts: string[]; shape: BingoShape };

// How a shape is drawn, in a 24 × 24 square.
export type BingoShapePath = { path: string; corner: number };

// With how many of its squares the reader's TBR could fill, each book in only one.
export type DealtBingo = BingoDeal & { fillable: number };

// What a new card's squares ask for, before it's started: authors (F21) or genres (F22).
export type DealNamesResult = { card?: string[]; error?: string };

export type DealResult = { card?: DealtBingo; error?: string };

// Five squares in a row, a column or a diagonal. `name` is as in "You made row 1".
export type BingoLine = { id: string; name: string; places: number[] };

// The card a square is on: its kind, and its genre, empty for
// all but the tropes. Only a custom one has a name.
export type ChallengeCard = { kind: ChallengeKind; genre: string; name?: string | null };

// A curated trope with its genres.
export type GenreTropes = { name: string; genres: string[] };

// A genre a trope card can be of: how many of the card's `tropes` a TBR book would fill.
export type TropeGenre = { name: string; covered: number; tropes: number };

// A square as stored: `asks` is what it wants, such as a letter or a trope.
export type StoredSquare = { place: number; asks: string };

// How the reader changed a bingo square's book, as stored: the read they chose, or none.
// `passedOver` are the reads that don't fill it by themselves, first the one taken out.
export type SquareChange = { readId: string | null; keptEmpty: boolean; passedOver: string[] };

// The same with the read that fills it. `isChanged` once the reader changed its book,
// which they can do once.
export type ChallengeSquare = StoredSquare & { read: ChallengeRead | null; isChanged?: boolean };

// One the reader can start.
export type ChallengeInfo = { kind: ChallengeKind; name: string };

// `place` is where a new one is among the year's, from 1.
export type ChallengeResult = { error?: string; place?: number };

// A challenge the reader wrote (F26), and what's wrong with one that can't be started.
export type CustomCard = { name: string; format: ChallengeFormat; prompts: string[] };
export type StartCustomResult = ChallengeResult & { field?: "name" | "prompts" };

// How many prompts a format takes, and how long each can be.
export type CustomLimits = { prompts: number; length: number };

export type CustomFormatInfo = { format: ChallengeFormat; name: string };

// What a square's popup says, in place of its usual. `close` closes it.
export type SquarePopupContent = (square: ChallengeSquare, close: () => void) => ReactNode;

// Books waiting in the TBR that would fill a square.
export type SuggestionsResult = { suggestions?: ListedBook[]; error?: string };

// A book that can take the place of a square's, and whether it seems to fit. The id is
// of the read.
export type SquareChoice = ListedBook & { isFitting: boolean };

export type ChoicesResult = { choices?: SquareChoice[]; error?: string };

// A challenge with empty squares, as the dashboard shows it (F36). `page` is its page's
// number in the journal.
export type OpenChallenge = {
  id: string;
  kind: ChallengeKind;
  genre: string;
  name: string;
  page: number;
  filled: number;
  total: number;
  books: (Pick<ListedBook, "id" | "title" | "coverUrl"> & StoredSquare)[];
  left: StoredSquare[];
};

// An empty square a book of the TBR fits (F37), on the challenge with this name and page.
// `isUnlinked` when the reader took the challenges out of the journal (F39).
export type FittingSquare = Pick<OpenChallenge, "id" | "name" | "page"> & { year: number; asks: string; isUnlinked?: boolean };

export type Challenge = {
  id: string;
  kind: ChallengeKind;
  look: ChallengeLook;
  genre: string;
  // Only a custom one has a name and a format.
  name?: string | null;
  format?: ChallengeFormat | null;
  // Only a bingo has one.
  shape?: BingoShape | null;
  squares: ChallengeSquare[];
  filled: number;
};
