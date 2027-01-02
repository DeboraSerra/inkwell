import type { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeSquare } from "@/types/challenges.type";

// A square of any challenge in words, for a screen reader.
export const squareLabel = ({ asks, read }: ChallengeSquare) => `${asks}: ${read?.title ?? "empty"}`;

// What an empty square's popup says when no book of the TBR fits it. A custom challenge's
// has none, since its free text can't be checked.
const NOTHING_FITS: Record<ChallengeKind, (asks: string, genre: string) => string> = {
  ALPHABET: (asks) => `Nothing in your TBR starts with ${asks}.`,
  TROPES: (asks, genre) => `Nothing in your TBR is ${genre} with ${asks}.`,
  BINGO: (asks) => `Nothing in your TBR fits “${asks}”.`,
  AUTHORS: (asks) => `Nothing in your TBR is by ${asks}.`,
  GENRES: (asks) => `Nothing in your TBR is ${asks}.`,
  CUSTOM: () => "",
};

export const nothingFits = (kind: ChallengeKind, asks: string, genre = "") => NOTHING_FITS[kind](asks, genre);
