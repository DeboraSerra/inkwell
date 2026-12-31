import type { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeBook, ChallengeCard, ChallengeRead, ChallengeSquare, GenreTropes, SquareChange, StoredSquare, TropeGenre } from "@/types/challenges.type";
import { normalizeAuthorName } from "@/server/books/dedupe";
import { fitsPrompt } from "./bingo.rules";
import { pickSome } from "./pick.rules";

// The rules of the reading challenges (Phase 11g). Pure functions with no I/O.

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

// The letter a title counts for: its first, without accents, skipping "The", "A"
// and "An". Null for one starting with a number, or with a letter that isn't A to Z.
export function titleLetter(title: string): string | null {
  const plain = title
    .normalize("NFKD")
    .replaceAll(/\p{M}/gu, "")
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/^(?:the|an?)\s+(?=\S)/i, "")
    .replace(/^[^\p{L}\p{N}]+/u, "");
  const letter = plain.charAt(0).toUpperCase();
  return ALPHABET.includes(letter) ? letter : null;
}

// A new card's squares, asking for each of these in order.
export const newSquares = (asks: readonly string[] = ALPHABET) => asks.map((one, index) => ({ place: index + 1, asks: one }));

const FITS: Record<ChallengeKind, (card: ChallengeCard, asks: string, book: ChallengeBook) => boolean> = {
  ALPHABET: (_, asks, { title }) => titleLetter(title) === asks,
  TROPES: (card, asks, { genre, trope }) => genre === card.genre && trope === asks,
  BINGO: (_, asks, book) => fitsPrompt(asks, book),
  AUTHORS: (_, asks, { authors }) => authors.some((name) => normalizeAuthorName(name) === normalizeAuthorName(asks)),
  GENRES: (_, asks, { genre }) => genre === asks,
  // Free text can't be checked: the reader chooses every book.
  CUSTOM: () => false,
};

export const fits = (card: ChallengeCard, asks: string, book: ChallengeBook) => FITS[card.kind](card, asks, book);

const TROPES_PER_CARD = 12;

const tropesOf = (genre: string, tropes: readonly GenreTropes[]) => tropes.filter(({ genres }) => genres.includes(genre)).map(({ name }) => name);

// How many of these books would fill each of the genre's tropes.
const countBooks = (genre: string, names: readonly string[], books: readonly ChallengeBook[]) =>
  new Map(names.map((name) => [name, books.filter((book) => fits({ kind: "TROPES", genre }, name, book)).length]));

// The genres with enough tropes for a card (11g3), and how many of the card's would
// have one of these books. Those with the most come first.
export function tropeGenres(tropes: readonly GenreTropes[], books: readonly ChallengeBook[]): TropeGenre[] {
  return [...new Set(tropes.flatMap(({ genres }) => genres))]
    .map((name) => ({ name, names: tropesOf(name, tropes) }))
    .filter(({ names }) => names.length >= TROPES_PER_CARD)
    .map(({ name, names }) => {
      const covered = [...countBooks(name, names, books).values()].filter((count) => count > 0).length;
      return { name, covered: Math.min(covered, TROPES_PER_CARD), tropes: TROPES_PER_CARD };
    })
    .sort((a, b) => b.covered - a.covered || a.name.localeCompare(b.name));
}

// A new card's tropes: those of the genre that most of these books would fill, with
// chance deciding between equals.
export function cardTropes(genre: string, tropes: readonly GenreTropes[], books: readonly ChallengeBook[], random: (below: number) => number): string[] {
  const names = tropesOf(genre, tropes);
  const count = countBooks(genre, names, books);
  return pickSome(names, names.length, random)
    .sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0))
    .slice(0, TROPES_PER_CARD);
}

export const AUTHORS_PER_CARD = 10;
export const GENRES_PER_CARD = 12;

// Longer than any name: a whole list of authors scraped as one.
const LONGEST_NAME = 80;

// The authors of these books the reader knows none of, each once however it's written (F21).
export function newAuthors(waiting: readonly string[], known: readonly string[]): string[] {
  const seen = new Set(["", "unknown", ...known.map(normalizeAuthorName)]);
  return waiting.filter((name) => {
    const key = normalizeAuthorName(name);
    if (seen.has(key) || name.length > LONGEST_NAME) return false;
    seen.add(key);
    return true;
  });
}

// Never on a genre card, as asked by the user.
const LEFT_OUT_GENRES = new Set(["How-To", "Nonfiction", "Textbook"]);

// The genres these books have that a card can ask for, each once (F22).
export const genresOf = (books: readonly Pick<ChallengeBook, "genre">[]) =>
  [...new Set(books.flatMap(({ genre }) => genre ?? []))].filter((genre) => !LEFT_OUT_GENRES.has(genre));

// A card as it was drawn: `count` names, each once and among those to draw from.
export const isDrawnCard = (names: readonly string[], count: number, drawnFrom: readonly string[]) =>
  names.length === count && new Set(names).size === names.length && names.every((name) => drawnFrom.includes(name));

// The reads the reader chose for squares, by place. One that's no longer among the
// year's finished ones doesn't count, and its square fills by itself again.
export const chosenReads = (squares: readonly (StoredSquare & Partial<SquareChange>)[], reads: readonly { read: ChallengeRead }[]) =>
  new Map(
    squares.flatMap(({ place, readId }): [number, ChallengeRead][] => {
      const chosen = readId && reads.find(({ read }) => read.id === readId);
      return chosen ? [[place, chosen.read]] : [];
    }),
  );

// The books in a card's squares, each at most once even when read twice in the year. A
// square whose book the reader changed keeps the one they chose. The hardest others are
// filled first, as asked by the user: those the fewest books of the TBR fit, then in the
// card's order. Each gets the first book finished that fits, with those taken out of a square
// last. When those are all in other squares, one moves if another can take its place, so as many
// squares as can be are filled.
export function fillSquares(
  card: ChallengeCard,
  squares: readonly (StoredSquare & Partial<SquareChange>)[],
  reads: readonly { read: ChallengeRead; book: ChallengeBook }[],
  tbr: readonly ChallengeBook[] = [],
): ChallengeSquare[] {
  const chosen = chosenReads(squares, reads);
  const chosenBooks = new Set([...chosen.values()].map(({ bookId }) => bookId));
  const takenOut = new Set(squares.map(({ passedOver }) => passedOver?.[0]));
  const inOrder = reads
    .filter(({ read }) => !chosenBooks.has(read.bookId))
    .toSorted((a, b) => Number(takenOut.has(a.read.id)) - Number(takenOut.has(b.read.id)));
  const hardestFirst = squares
    .filter(({ place }) => !chosen.has(place))
    .map(({ place, asks, passedOver = [] }) => ({
      place,
      waiting: tbr.filter((book) => fits(card, asks, book)).length,
      fitting: inOrder.filter(({ read, book }) => fits(card, asks, book) && !passedOver.includes(read.id)).map(({ read }) => read),
    }))
    .sort((a, b) => a.waiting - b.waiting);
  type Open = (typeof hardestFirst)[number];
  const filled = new Map(chosen);
  const holders = new Map<string, Open>();
  const fill = (square: Open, tried: Set<string>): boolean => {
    const read =
      square.fitting.find(({ bookId }) => !holders.has(bookId)) ??
      square.fitting.find(({ bookId }) => {
        const holder = holders.get(bookId);
        if (!holder || tried.has(bookId)) return false;
        tried.add(bookId);
        return fill(holder, tried);
      });
    if (!read) return false;
    filled.set(square.place, read);
    holders.set(read.bookId, square);
    return true;
  };
  for (const square of hardestFirst) fill(square, new Set());
  return squares.map(({ place, asks, keptEmpty = false }) => ({ place, asks, read: filled.get(place) ?? null, isChanged: keptEmpty || chosen.has(place) }));
}

// How many squares these books could fill between them, each in only one.
export const countFillable = (card: ChallengeCard, squares: readonly StoredSquare[], books: readonly ChallengeBook[]) => {
  const reads = books.map((book, index) => ({ read: { id: String(index), bookId: String(index), title: book.title, coverUrl: null }, book }));
  return fillSquares(card, squares, reads, books).filter(({ read }) => read).length;
};
