import { expect, it } from "vitest";
import { hasWinner, nextPair, samePair, withAnswers } from "@/lib/matrix-pairs";
import { matrixPairs, matrixPlaces } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixChoice, MatrixPair } from "@/types/matrix.type";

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

const matrixOf = (count: number, winnerOf: (pair: MatrixPair) => number, unchosen = 0): Matrix => {
  const months = Array.from({ length: count }, (_, index) => index + 1);
  const choices: MatrixChoice[] = matrixPairs(months).slice(unchosen).map((pair) => ({ pair, winner: winnerOf(pair) }));
  const books = months.map((month) => ({ month, book: { readId: `r${month}`, id: `b${month}`, title: "Dune", coverUrl: null } }));
  return { books, choices, places: matrixPlaces(months, choices) };
};
const later = (pair: MatrixPair) => pair[1];
// Each of three wins once.
const circle = (pair: MatrixPair) => (String(pair) === "1,3" ? 1 : pair[1]);

it.each([
  ["with a book for every month, the year not over", matrixOf(12, later), "2026-12-28", true],
  ["with fewer once the year is over", matrixOf(3, later), "2027-01-01", true],
  ["with fewer while more can come", matrixOf(3, later), "2026-12-31", false],
  ["with a pair left", matrixOf(12, later, 1), "2027-01-01", false],
  ["with a shared first place", matrixOf(3, circle), "2027-01-01", false],
  ["with one book, and nothing to choose", matrixOf(1, later), "2027-01-01", false],
])("says if 2026 has its winner %s", (_, matrix, today, expected) => {
  expect(hasWinner(matrix, 2026, today)).toBe(expected);
});
