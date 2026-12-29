import { describe, expect, it } from "vitest";
import { hasWinner, matrixChoices, matrixPairs, matrixPlaces, toStoredChoice } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixChoice, MatrixPair } from "@/types/matrix.type";

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index + 1);
// "2>1": the second month's book was liked more than the first's.
const choices = (...texts: string[]): MatrixChoice[] =>
  texts.map((text) => {
    const [winner, loser] = text.split(">").map(Number);
    return { pair: winner < loser ? [winner, loser] : [loser, winner], winner };
  });
const places = (count: number, ...texts: string[]) => matrixPlaces(upTo(count), choices(...texts)).map(({ month, wins, place }) => [month, wins, place]);

describe("matrixPairs", () => {
  it("has every pair once, by row, whatever the months' order", () => {
    expect(matrixPairs([4, 1, 3])).toEqual([[1, 3], [1, 4], [3, 4]]);
    expect([0, 1, 2, 11, 12].map((count) => matrixPairs(upTo(count)).length)).toEqual([0, 0, 1, 55, 66]);
  });
});

describe("matrixPlaces", () => {
  it("ranks the user's paper matrix, from A to K", () => {
    const WINS = [5, 0, 2, 8, 9, 3, 1, 10, 4, 6, 7];
    const letters = upTo(WINS.length);
    const chosen = matrixPairs(letters).map((pair) => ({ pair, winner: WINS[pair[0] - 1] > WINS[pair[1] - 1] ? pair[0] : pair[1] }));
    const ranked = matrixPlaces(letters, chosen);
    // H, E and D: HP, Astrid Parker Doesn't Fail and Silver Tears.
    expect(ranked.slice(0, 3)).toEqual([{ month: 8, wins: 10, place: 1 }, { month: 5, wins: 9, place: 2 }, { month: 4, wins: 8, place: 3 }]);
    expect(letters.map((month) => ranked.find((one) => one.month === month)?.wins)).toEqual(WINS);
    expect(ranked.map(({ place }) => place)).toEqual(letters);
    expect(ranked.reduce((sum, { wins }) => sum + wins, 0)).toBe(55);
  });

  it("orders two with the same wins by the pair between them", () => {
    // 1 and 2 have two each, 3 and 4 one each.
    expect(places(4, "2>1", "1>3", "1>4", "3>2", "2>4", "4>3")).toEqual([[2, 2, 1], [1, 2, 2], [4, 1, 3], [3, 1, 4]]);
  });

  it("shares the place of three in a circle, and goes on after them", () => {
    expect(places(4, "1>2", "2>3", "3>1", "1>4", "2>4", "3>4")).toEqual([[1, 2, 1], [2, 2, 1], [3, 2, 1], [4, 0, 4]]);
  });

  it("ranks what's chosen so far, sharing the place while a pair isn't chosen", () => {
    expect(places(3)).toEqual([[1, 0, 1], [2, 0, 1], [3, 0, 1]]);
    expect(places(3, "3>1")).toEqual([[3, 1, 1], [1, 0, 2], [2, 0, 2]]);
    expect(places(4, "1>3", "2>4")).toEqual([[1, 1, 1], [2, 1, 1], [3, 0, 3], [4, 0, 3]]);
  });

  it("takes one book or none, and leaves out choices of a month that isn't there", () => {
    expect(places(1)).toEqual([[1, 0, 1]]);
    expect(places(0)).toEqual([]);
    expect(places(2, "2>1", "1>5", "1>6")).toEqual([[2, 1, 1], [1, 0, 2]]);
  });
});

describe("stored choices", () => {
  const books = [[2, "z"], [5, "a"], [9, "m"]].map(([month, readId]) => ({ month: Number(month), book: { readId: String(readId), id: `book-${readId}`, title: "", coverUrl: null } }));

  it("has one row for a pair, whichever was liked more", () => {
    expect(toStoredChoice("a", "z")).toEqual({ firstReadId: "a", secondReadId: "z", isFirstLiked: true });
    expect(toStoredChoice("z", "a")).toEqual({ firstReadId: "a", secondReadId: "z", isFirstLiked: false });
  });

  it("is read back by month, the earlier first", () => {
    expect(matrixChoices(books, [toStoredChoice("z", "a"), toStoredChoice("m", "a")])).toEqual([{ pair: [2, 5], winner: 2 }, { pair: [5, 9], winner: 9 }]);
  });

  it("leaves out those of a book that isn't its month's anymore", () => {
    expect(matrixChoices(books, [toStoredChoice("z", "gone"), toStoredChoice("gone", "a")])).toEqual([]);
  });
});

const matrixOf = (count: number, winnerOf: (pair: MatrixPair) => number, unchosen = 0): Matrix => {
  const months = Array.from({ length: count }, (_, index) => index + 1);
  const chosen: MatrixChoice[] = matrixPairs(months).slice(unchosen).map((pair) => ({ pair, winner: winnerOf(pair) }));
  const books = months.map((month) => ({ month, book: { readId: `r${month}`, id: `b${month}`, title: "Dune", coverUrl: null } }));
  return { available: months, books, choices: chosen, places: matrixPlaces(months, chosen) };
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
