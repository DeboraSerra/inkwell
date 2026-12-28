import type { ChallengeKind } from "@/generated/prisma/enums";

// A finished read of the challenge's year.
export type ChallengeRead = { id: string; title: string };

// A square as stored: `asks` is what it wants, such as a letter, and `readId` the
// read the reader chose, if any. `keptEmpty` is one they took the book out of.
export type StoredSquare = { place: number; asks: string; readId: string | null; keptEmpty: boolean };

// The same with the read shown in it. `isChosen` is whether the reader put it there.
export type ChallengeSquare = { place: number; asks: string; read: ChallengeRead | null; isChosen: boolean };

export type Challenge = {
  id: string;
  kind: ChallengeKind;
  squares: ChallengeSquare[];
  filled: number;
};
