import { describe, expect, it } from "vitest";
import { canRollFor, diceChallenges } from "@/lib/dice-challenges";

const square = (id: string, page: number) => ({ id, name: `Name ${id}`, page, year: 2027, asks: "E" });
const book = (id: string, ...fits: ReturnType<typeof square>[]) => ({ id, title: id, authors: [], coverUrl: null, fits });

describe("diceChallenges", () => {
  it("has each challenge once with its books, in the journal's order", () => {
    const challenges = diceChallenges([book("a", square("c2", 3)), book("b"), book("c", square("c1", 2), square("c2", 3))]);
    expect(challenges.map(({ name, books }) => [name, books.map(({ id }) => id)])).toEqual([
      ["Name c1", ["c"]],
      ["Name c2", ["a", "c"]],
    ]);
    expect(challenges.map(canRollFor)).toEqual([false, true]);
    expect(diceChallenges([book("a")])).toEqual([]);
  });
});
