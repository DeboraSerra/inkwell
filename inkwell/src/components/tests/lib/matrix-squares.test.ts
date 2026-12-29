import { expect, it } from "vitest";
import { pairAfterKey } from "@/lib/matrix-squares";

const MONTHS = [1, 3, 4, 8];

it.each([
  ["ArrowRight", [1, 8], [3, 8]],
  ["ArrowRight", [4, 8], [8, 8]],
  ["ArrowRight", [8, 8], [8, 8]],
  ["ArrowLeft", [4, 8], [3, 8]],
  ["ArrowLeft", [1, 8], [1, 8]],
  ["ArrowDown", [1, 4], [1, 8]],
  ["ArrowDown", [1, 8], [1, 8]],
  ["ArrowUp", [1, 4], [1, 3]],
  ["ArrowUp", [3, 4], [3, 3]],
  ["ArrowUp", [3, 3], [3, 3]],
  ["Home", [4, 8], [1, 8]],
  ["End", [1, 8], [8, 8]],
] as const)("%s goes from %j to %j", (key, from, to) => {
  expect(pairAfterKey(from, MONTHS, key)).toEqual(to);
});

it("leaves other keys alone", () => {
  expect(pairAfterKey([1, 3], MONTHS, "Enter")).toBeUndefined();
});
