import type { ChallengeSquare } from "@/types/challenges.type";

// A letter's square in words, for a screen reader.
export const letterLabel = ({ asks, read }: ChallengeSquare) => `${asks}: ${read?.title ?? "empty"}`;
