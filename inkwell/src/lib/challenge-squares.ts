import type { ChallengeSquare } from "@/types/challenges.type";

// A letter's or a trope's square in words, for a screen reader.
export const squareLabel = ({ asks, read }: ChallengeSquare) => `${asks}: ${read?.title ?? "empty"}`;
