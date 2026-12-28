import type { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeRead, ChallengeSquare, StoredSquare } from "@/types/challenges.type";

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

// What each of a new card's squares asks for, in order.
const ASKS: Record<ChallengeKind, readonly string[]> = { ALPHABET };

export const newSquares = (kind: ChallengeKind) => ASKS[kind].map((asks, index) => ({ place: index + 1, asks }));

const FITS: Record<ChallengeKind, (asks: string, book: { title: string }) => boolean> = {
  ALPHABET: (asks, { title }) => titleLetter(title) === asks,
};

export const fits = (kind: ChallengeKind, asks: string, book: { title: string }) => FITS[kind](asks, book);

export const SUGGESTIONS = 5;

// Some of them, picked by chance, each at most once. `random` gives a
// whole number under the one it gets.
export function pickSome<T>(items: readonly T[], count: number, random: (below: number) => number): T[] {
  const left = [...items];
  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(random(left.length), 1)[0]);
}

// The reads in a card's squares: each, in the order given, goes in the first open
// square it fits, and fills no other. The reader doesn't choose them (11g2).
export function fillSquares(kind: ChallengeKind, squares: readonly StoredSquare[], reads: readonly ChallengeRead[]): ChallengeSquare[] {
  const filled: ChallengeSquare[] = squares.map(({ place, asks }) => ({ place, asks, read: null }));
  for (const read of reads) {
    const open = filled.find((square) => !square.read && fits(kind, square.asks, read));
    if (open) open.read = read;
  }
  return filled;
}
