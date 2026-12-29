import { describe, expect, it } from "vitest";
import { madeLines } from "@/server/challenges/bingo-lines.rules";
import { bingoSquares, PROMPTS } from "@/server/challenges/bingo.rules";

const read = { id: "r", bookId: "b", title: "Dune", coverUrl: null };
const card = (...filled: number[]) =>
  bingoSquares(PROMPTS.slice(0, 24).map(({ asks }) => asks)).map((square) => ({ ...square, read: filled.includes(square.place) ? read : null }));
const made = (...filled: number[]) => madeLines(card(...filled)).map(({ id }) => id);

describe("the lines of a bingo card", () => {
  it.each([
    ["a row", [6, 7, 8, 9, 10], ["row-2"]],
    ["a column", [5, 10, 15, 20, 25], ["column-5"]],
    ["one diagonal, with the free square", [1, 7, 19, 25], ["diagonal-down"]],
    ["the other, with the free square", [5, 9, 17, 21], ["diagonal-up"]],
    ["the middle row, with the free square", [11, 12, 14, 15], ["row-3"]],
    ["two at once", [1, 2, 3, 4, 5, 6, 11, 16, 21], ["row-1", "column-1"]],
  ])("finds %s", (_, filled, expected) => expect(made(...filled)).toEqual(expected));

  it("finds none in an empty card, one nearly there, or five in a row over two rows", () => {
    expect(made()).toEqual([]);
    expect(made(6, 7, 8, 9)).toEqual([]);
    expect(made(3, 4, 5, 6, 7)).toEqual([]);
  });

  it("loses a line when a read in it is removed", () => {
    expect(made(6, 7, 8, 9, 10)).toEqual(["row-2"]);
    expect(made(6, 7, 9, 10)).toEqual([]);
  });

  it("finds all twelve in a full card", () => {
    expect(made(...Array.from({ length: 25 }, (_, index) => index + 1))).toHaveLength(12);
  });
});
