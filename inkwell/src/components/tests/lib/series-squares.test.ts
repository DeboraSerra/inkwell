import { expect, it } from "vitest";
import { addToSquares, moveToSquare } from "@/lib/series-squares";

const at = (square: number, bookId: string) => ({ square, bookId });

it("adds a book to the first empty square, then past the last", () => {
  expect(addToSquares([], "a")).toEqual([at(1, "a")]);
  expect(addToSquares([at(1, "a"), at(3, "c")], "b")).toEqual([at(1, "a"), at(2, "b"), at(3, "c")]);
  expect(addToSquares([at(1, "a"), at(2, "b")], "c")).toEqual([at(1, "a"), at(2, "b"), at(3, "c")]);
});

it("moves a book to an empty square, or changes places with the one there", () => {
  const choices = [at(1, "a"), at(2, "b")];
  expect(moveToSquare(choices, "a", 5)).toEqual([at(2, "b"), at(5, "a")]);
  expect(moveToSquare(choices, "a", 2)).toEqual([at(1, "b"), at(2, "a")]);
  expect(moveToSquare(choices, "gone", 2)).toEqual(choices);
});
