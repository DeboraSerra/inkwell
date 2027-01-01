import type { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeCard } from "@/types/challenges.type";

// The lines of the page that lists a year's challenges. Pure functions with no I/O.

// What it has room for on the smallest notebook, each tall enough to tap (ContentsLine.tsx).
export const CHALLENGE_LINES = 18;

// Those with one line, started or not. The others have a line that always stays, with
// those started under it.
export const isOnceAYear = (kind: ChallengeKind) => kind !== "TROPES" && kind !== "BINGO" && kind !== "CUSTOM";

const ALWAYS_THERE = 6;

// Whether a year with these can have another of that kind without its list outgrowing the
// page, which is the limit (asked by the user).
export const hasLineLeft = (challenges: readonly Pick<ChallengeCard, "kind">[], kind: ChallengeKind) =>
  isOnceAYear(kind) || ALWAYS_THERE + challenges.filter((one) => !isOnceAYear(one.kind)).length < CHALLENGE_LINES;
