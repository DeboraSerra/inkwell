import type { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeBook, ChallengeCard, ChallengeRead, ChallengeSquare, GenreTropes, StoredSquare, TropeGenre } from "@/types/challenges.type";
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

// The books in a card's squares, each at most once even when read twice in the year. The
// reader doesn't choose them (11g2). The hardest squares are filled first, as asked by
// the user: those the fewest books of the TBR fit, then in the card's order. Each gets the first
// book finished that fits. When those are all in other squares, one moves if another
// can take its place, so as many squares as can be are filled.
export function fillSquares(
  card: ChallengeCard,
  squares: readonly StoredSquare[],
  reads: readonly { read: ChallengeRead; book: ChallengeBook }[],
  tbr: readonly ChallengeBook[] = [],
): ChallengeSquare[] {
  const hardestFirst = squares
    .map(({ asks }, index) => ({
      index,
      waiting: tbr.filter((book) => fits(card, asks, book)).length,
      fitting: reads.filter(({ book }) => fits(card, asks, book)).map(({ read }) => read),
    }))
    .sort((a, b) => a.waiting - b.waiting);
  type Open = (typeof hardestFirst)[number];
  const filled = new Map<number, ChallengeRead>();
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
    filled.set(square.index, read);
    holders.set(read.bookId, square);
    return true;
  };
  for (const square of hardestFirst) fill(square, new Set());
  return squares.map(({ place, asks }, index) => ({ place, asks, read: filled.get(index) ?? null }));
}
