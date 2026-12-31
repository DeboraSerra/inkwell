import { expect, it } from "vitest";
import { pieceAfterKey, pieceOutline } from "@/lib/booktris-board";

it("puts a piece's button around its squares, cut to them", () => {
  const { box, shape } = pieceOutline([[3, 28], [3, 29], [4, 29]]);
  expect(box).toEqual({ left: "25%", top: `${(28 / 30) * 100}%`, width: `${(2 / 12) * 100}%`, height: `${(2 / 30) * 100}%` });
  // The last square: the bottom right quarter.
  expect(shape).toContain("50% 50%, 100% 50%, 100% 100%, 50% 100%, 50% 50%");
});

it("moves through the pieces with the arrows, never past an end", () => {
  expect(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End", "a"].map((key) => pieceAfterKey(1, 5, key))).toEqual([2, 2, 0, 0, 0, 4, undefined]);
  expect(pieceAfterKey(4, 5, "ArrowRight")).toBe(4);
  expect(pieceAfterKey(0, 5, "ArrowLeft")).toBe(0);
});
