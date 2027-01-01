import { describe, expect, it } from "vitest";
import { ChallengeKind } from "@/generated/prisma/enums";
import { openChallenges } from "@/server/challenges/open-challenges.rules";
import type { Challenge } from "@/types/challenges.type";

const ALL = Object.values(ChallengeKind);
const challenge = (id: string, kind: ChallengeKind, filled: number, total: number, fields: Partial<Challenge> = {}): Challenge => ({
  id,
  kind,
  look: "CLASSIC" as never,
  genre: "",
  filled,
  squares: Array.from({ length: total }, (_, index) => ({
    place: index + 1,
    asks: `Asks ${index + 1}`,
    read: index < filled ? { id: `r${index}`, bookId: `b${index}`, title: `Book ${index}`, coverUrl: null } : null,
  })),
  ...fields,
});

describe("openChallenges", () => {
  it("has the books so far and what's left", () => {
    expect(openChallenges([challenge("c1", "ALPHABET", 1, 2)], ALL)).toEqual([
      { id: "c1", kind: "ALPHABET", genre: "", name: "Alphabet", page: 2, filled: 1, total: 2, books: [{ id: "b0", title: "Book 0", coverUrl: null, place: 1, asks: "Asks 1" }], left: [{ place: 2, asks: "Asks 2" }] },
    ]);
  });

  it("leaves out the full ones and the kinds not shown, keeping the others' names and pages", () => {
    const year = [
      challenge("c1", "ALPHABET", 0, 3),
      challenge("c2", "TROPES", 0, 3, { genre: "Fantasy" }),
      challenge("c3", "BINGO", 3, 3),
      challenge("c4", "BINGO", 1, 3),
      challenge("c5", "CUSTOM", 0, 3, { name: "My challenge" }),
    ];
    expect(openChallenges(year, ALL.filter((kind) => kind !== "ALPHABET")).map(({ name, page }) => [name, page])).toEqual([
      ["Fantasy trope", 3],
      ["Bingo 2", 5],
      ["My challenge", 6],
    ]);
  });

  it("has none when all are full, or there are none", () => {
    expect(openChallenges([challenge("c1", "GENRES", 2, 2)], ALL)).toEqual([]);
    expect(openChallenges([], ALL)).toEqual([]);
  });
});
