import type { ChallengeBook } from "@/types/challenges.type";

// A book nothing is known of but its title, except for what's given.
export const bookWith = (known: Partial<ChallengeBook> = {}): ChallengeBook => ({
  title: "Some Book",
  genre: null,
  trope: null,
  tags: [],
  length: null,
  formats: [],
  authors: [],
  daysOwned: null,
  isReread: false,
  read: null,
  ...known,
});
