import type { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeBook, ChallengeCard, ChallengeRead, ChallengeSquare, GenreTropes, StoredSquare, TropeGenre } from "@/types/challenges.type";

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

export const SUGGESTIONS = 5;

// Some of them, picked by chance, each at most once. `random` gives a
// whole number under the one it gets.
export function pickSome<T>(items: readonly T[], count: number, random: (below: number) => number): T[] {
  const left = [...items];
  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(random(left.length), 1)[0]);
}

// The reads in a card's squares: each, in the order given, goes in the first open
// square it fits, and fills no other. The reader doesn't choose them (11g2).
export function fillSquares(
  card: ChallengeCard,
  squares: readonly StoredSquare[],
  reads: readonly { read: ChallengeRead; book: ChallengeBook }[],
): ChallengeSquare[] {
  const filled: ChallengeSquare[] = squares.map(({ place, asks }) => ({ place, asks, read: null }));
  for (const { read, book } of reads) {
    const open = filled.find((square) => !square.read && fits(card, square.asks, book));
    if (open) open.read = read;
  }
  return filled;
}
