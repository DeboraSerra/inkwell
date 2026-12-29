import { expect, it } from "vitest";
import { addToSquares, closeGaps, moveToSquare } from "@/lib/series-squares";

const at = (square: number, bookId: string) => ({ square, bookId });

it("adds a book to the first empty square, then past the last", () => {
  expect(addToSquares([], "a")).toEqual([at(1, "a")]);
  expect(addToSquares([at(1, "a"), at(3, "c")], "b")).toEqual([at(1, "a"), at(2, "b"), at(3, "c")]);
  expect(addToSquares([at(1, "a"), at(2, "b")], "c")).toEqual([at(1, "a"), at(2, "b"), at(3, "c")]);
});

it("moves a book, those between making room", () => {
  const choices = [at(1, "a"), at(2, "b"), at(3, "c")];
  expect(moveToSquare(choices, "a", 3)).toEqual([at(1, "b"), at(2, "c"), at(3, "a")]);
  expect(moveToSquare(choices, "c", 1)).toEqual([at(1, "c"), at(2, "a"), at(3, "b")]);
  expect(moveToSquare(choices, "b", 3)).toEqual([at(1, "a"), at(2, "c"), at(3, "b")]);
  // Past the last one, and back over an empty square, which moves too.
  expect(moveToSquare(choices, "c", 5)).toEqual([at(1, "a"), at(2, "b"), at(5, "c")]);
  expect(moveToSquare([at(1, "a"), at(4, "d")], "d", 1)).toEqual([at(1, "d"), at(2, "a")]);
  expect(moveToSquare(choices, "b", 2)).toEqual(choices);
  expect(moveToSquare(choices, "gone", 2)).toEqual(choices);
});

it("closes the gaps, in the same order", () => {
  expect(closeGaps([at(5, "c"), at(2, "a"), at(3, "b")])).toEqual([at(1, "a"), at(2, "b"), at(3, "c")]);
});
