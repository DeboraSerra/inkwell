import type { ChallengeSquare } from "@/types/challenges.type";

// A square of any challenge in words, for a screen reader.
export const squareLabel = ({ asks, read }: ChallengeSquare) => `${asks}: ${read?.title ?? "empty"}`;
