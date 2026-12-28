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

const FITS: Record<ChallengeKind, (asks: string, read: ChallengeRead) => boolean> = {
  ALPHABET: (asks, read) => titleLetter(read.title) === asks,
};

export const fits = (kind: ChallengeKind, asks: string, read: ChallengeRead) => FITS[kind](asks, read);

// The reads in a card's squares. Those the reader chose come first; then each
// other read, in the order given, goes in the first open square it fits. A read
// fills one square of a card at most. A chosen one that isn't in `reads` any more,
// such as one moved to another year, leaves its square to fill by itself.
export function fillSquares(kind: ChallengeKind, squares: readonly StoredSquare[], reads: readonly ChallengeRead[]): ChallengeSquare[] {
  const byId = new Map(reads.map((read) => [read.id, read]));
  const filled = squares.map(({ place, asks, readId, keptEmpty }) => {
    const read = (readId !== null && byId.get(readId)) || null;
    return { place, asks, read, isChosen: read !== null, keptEmpty };
  });
  const used = new Set(filled.map(({ read }) => read?.id));
  for (const read of reads) {
    if (used.has(read.id)) continue;
    const open = filled.find((square) => !square.read && !square.keptEmpty && fits(kind, square.asks, read));
    if (open) open.read = read;
  }
  return filled.map(({ keptEmpty: _, ...square }) => square);
}
