import { describe, expect, it } from "vitest";
import { ChallengeKind } from "@/generated/prisma/enums";
import { PROMPTS } from "@/server/challenges/bingo.rules";
import { challengesToFill, fittingSquares, openChallenges } from "@/server/challenges/open-challenges.rules";
import type { Challenge, ChallengeBook } from "@/types/challenges.type";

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

describe("fittingSquares", () => {
  const book = (id: string, title: string, genre: string | null = null) => ({
    id,
    book: { title, genre, trope: null, tags: [], length: null, formats: [], authors: [], daysOwned: null, isReread: false, read: null } satisfies ChallengeBook,
  });
  const squares = (...asks: string[]) => asks.map((one, index) => ({ place: index + 1, asks: one, read: null }));
  const taken = (asks: string, bookId: string) => ({ place: 9, asks, read: { id: "r", bookId, title: "Taken", coverUrl: null } });
  const alphabet = challenge("c1", "ALPHABET", 1, 0, { squares: [...squares("E", "I"), taken("D", "dune")] });
  const genres = challenge("c2", "GENRES", 0, 0, { squares: squares("Horror", "Romance") });

  it("has one square for each challenge a book fits, and leaves out the others", () => {
    const fitting = fittingSquares([alphabet, genres], 2027, [book("it", "It", "Horror"), book("emma", "Emma"), book("x", "Ulysses")]);
    expect([...fitting]).toEqual([
      ["it", [{ id: "c1", name: "Alphabet", page: 2, year: 2027, asks: "I" }, { id: "c2", name: "Genre", page: 3, year: 2027, asks: "Horror" }]],
      ["emma", [{ id: "c1", name: "Alphabet", page: 2, year: 2027, asks: "E" }]],
    ]);
  });

  it("leaves out a filled square, and a book that's on the challenge", () => {
    expect(fittingSquares([alphabet], 2027, [book("dracula", "Dracula"), book("dune", "Emma")]).size).toBe(0);
  });

  it("leaves out a book that's on another of the year's bingos", () => {
    const [{ asks, book: fitting }] = PROMPTS.flatMap((prompt) => {
      const one = book("reread", "Emma", "Romance").book;
      return prompt.fits(one) ? [{ asks: prompt.asks, book: one }] : [];
    });
    const open = challenge("b2", "BINGO", 0, 0, { squares: squares(asks) });
    const full = challenge("b1", "BINGO", 1, 0, { squares: [taken("Anything", "reread")] });
    const books = [{ id: "reread", book: fitting }, { id: "other", book: fitting }];
    expect([...fittingSquares([full, open], 2027, books)]).toEqual([["other", [{ id: "b2", name: "Bingo 2", page: 3, year: 2027, asks }]]]);
  });

  it("has nothing to fill with no challenges, only full ones or only a custom one", () => {
    const custom = challenge("c3", "CUSTOM", 0, 2, { name: "Mine" });
    for (const year of [[], [challenge("c1", "GENRES", 2, 2)], [custom]]) {
      expect(challengesToFill(year)).toEqual([]);
      expect(fittingSquares(year, 2027, [book("emma", "Asks 1")]).size).toBe(0);
    }
  });
});
