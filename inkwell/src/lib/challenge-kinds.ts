import type { ChallengeCard, ChallengeInfo } from "@/types/challenges.type";

// The challenges a reader can start, in the order of the enum, which is the order
// of their pages. A year can have a trope challenge for each genre.
export const CHALLENGES: readonly ChallengeInfo[] = [
  { kind: "ALPHABET", name: "Alphabet challenge" },
  { kind: "TROPES", name: "Trope challenge" },
];

// Once started, a trope challenge is named after its genre.
export const challengeName = ({ kind, genre }: ChallengeCard) =>
  kind === "TROPES" ? `${genre} trope challenge` : (CHALLENGES.find((one) => one.kind === kind)?.name ?? "Challenge");

// The trope challenges are numbered among themselves, in the order of their pages.
export const challengeNumbers = (cards: readonly ChallengeCard[]) => {
  const tropes = cards.filter(({ kind }) => kind === "TROPES");
  return cards.map((card) => (card.kind === "TROPES" ? tropes.indexOf(card) + 1 : undefined));
};

// More than a year can have: beyond it, an address was never a challenge's page.
export const MOST_CHALLENGES = 30;

// The number of a challenge's page, by its place among the year's: they come after
// the page to pick one.
export const challengePage = (place: number) => place + 1;
