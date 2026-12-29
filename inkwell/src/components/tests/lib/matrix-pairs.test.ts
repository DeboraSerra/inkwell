import { expect, it } from "vitest";
import { nextPair, samePair, withAnswers } from "@/lib/matrix-pairs";
import { matrixPairs } from "@/server/matrix/matrix.rules";
import type { MatrixPair } from "@/types/matrix.type";

const YEAR = matrixPairs(Array.from({ length: 12 }, (_, index) => index + 1));

const askAll = (pairs: readonly MatrixPair[]) => {
  const asked: MatrixPair[] = [];
  for (let left = [...pairs]; left.length > 0; ) {
    const next = nextPair(left, asked, []);
    if (!next) break;
    asked.push(next);
    left = left.filter((pair) => !samePair(pair, next));
  }
  return asked;
};

it("asks about each of the 66 pairs once, never the same book three times in a row", () => {
  const asked = askAll(YEAR);
  expect(new Set(asked.map(String)).size).toBe(66);
  const threes = asked.slice(2).filter((pair, index) => pair.some((month) => asked[index].includes(month) && asked[index + 1].includes(month)));
  expect(threes).toEqual([]);
});

it("changes books from one pair to the next while it can", () => {
  const asked = askAll(YEAR).slice(0, 40);
  expect(asked.slice(1).filter((pair, index) => pair.some((month) => asked[index].includes(month)))).toEqual([]);
});

it("leaves skipped pairs for last, in the order they were skipped", () => {
  const left: MatrixPair[] = [[1, 2], [1, 3], [2, 3]];
  expect(nextPair(left, [], [[1, 2]])).toEqual([1, 3]);
  expect(nextPair([[1, 2], [2, 3]], [], [[2, 3], [1, 2]])).toEqual([2, 3]);
  expect(nextPair([[1, 2]], [], [[2, 3], [1, 2]])).toEqual([1, 2]);
  expect(nextPair([], [], [[1, 2]])).toBeUndefined();
});

it("puts a new answer in place of the old one", () => {
  expect(withAnswers([{ pair: [1, 2], winner: 1 }, { pair: [1, 3], winner: 1 }], [{ pair: [1, 2], winner: 2 }])).toEqual([
    { pair: [1, 3], winner: 1 },
    { pair: [1, 2], winner: 2 },
  ]);
});
