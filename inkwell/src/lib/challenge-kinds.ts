import type { ChallengeCard, ChallengeInfo } from "@/types/challenges.type";

// The challenges a reader can start, in the order of the enum, which is the order
// of their pages. A year can have a trope challenge for each genre, and another bingo
// each time the others are full.
export const CHALLENGES: readonly ChallengeInfo[] = [
  { kind: "ALPHABET", name: "Alphabet challenge" },
  { kind: "TROPES", name: "Trope challenge" },
  { kind: "BINGO", name: "Bingo challenge" },
  { kind: "AUTHORS", name: "Author challenge" },
  { kind: "GENRES", name: "Genre challenge" },
  { kind: "CUSTOM", name: "Custom challenge" },
];

// Once started, a trope challenge is named after its genre, and a custom one by the reader.
export const challengeName = ({ kind, genre, name }: ChallengeCard) => {
  if (kind === "TROPES") return `${genre} trope challenge`;
  return name ?? CHALLENGES.find((one) => one.kind === kind)?.name ?? "Challenge";
};

// What a card is called with the others it's numbered with, if any: the trope challenges,
// and the bingos once a year has two.
export const challengeGroups = (cards: readonly ChallengeCard[]) => {
  const hasBingos = cards.filter(({ kind }) => kind === "BINGO").length > 1;
  return cards.map(({ kind }) => {
    if (kind === "TROPES") return "Trope challenges";
    return kind === "BINGO" && hasBingos ? "Bingo challenges" : undefined;
  });
};

// Numbered within their group, in the order of their pages.
export const challengeNumbers = (cards: readonly ChallengeCard[]) => {
  const groups = challengeGroups(cards);
  return groups.map((group, index) => group && groups.slice(0, index + 1).filter((one) => one === group).length);
};

// Short enough for a tab: "Alphabet", "Fantasy trope", "Bingo 2". The bingos are only
// numbered once a year has two.
export const challengeTabs = (cards: readonly ChallengeCard[]) => {
  const numbers = challengeNumbers(cards);
  return cards.map((card, index) => {
    if (card.kind === "CUSTOM") return challengeName(card);
    const name = challengeName(card).replace(/ challenge$/, "");
    return card.kind === "BINGO" && numbers[index] ? `${name} ${numbers[index]}` : name;
  });
};

// More than a year can have: beyond it, an address was never a challenge's page.
export const MOST_CHALLENGES = 40;

// The number of a challenge's page, by its place among the year's: they come after
// the page to pick one.
export const challengePage = (place: number) => place + 1;
