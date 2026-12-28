import type { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeInfo } from "@/types/challenges.type";

// The challenges a reader can start, in the order of the enum, which is the order
// of their pages.
export const CHALLENGES: readonly ChallengeInfo[] = [
  { kind: "ALPHABET", name: "Alphabet challenge" },
];

export const challengeName = (kind: ChallengeKind) => CHALLENGES.find((one) => one.kind === kind)?.name ?? "Challenge";

// The number of a challenge's page, by its place among the year's: they come after
// the page to pick one.
export const challengePage = (place: number) => place + 1;
