import { describe, expect, it } from "vitest";
import { fillSquares, newSquares, pickSome, titleLetter } from "@/server/challenges/challenge.rules";

describe("titleLetter", () => {
  it.each([
    ["Dune", "D"],
    ["the Hobbit", "H"],
    ["A Court of Thorns and Roses", "C"],
    ["An Ember in the Ashes", "E"],
    ["Anathem", "A"],
    ["Theo", "T"],
    ["A", "A"],
    ["Élan", "E"],
    ["“The Raven”", "R"],
    ["The 'Salem Witch", "S"],
    ["'Salem's Lot", "S"],
    ["1984", null],
    ["The 100", null],
    ["Война и мир", null],
    ["", null],
  ])("%s counts for %s", (title, letter) => expect(titleLetter(title)).toBe(letter));
});

it("has a square for each letter of the alphabet", () => {
  const squares = newSquares("ALPHABET");
  expect(squares).toHaveLength(26);
  expect([squares[0], squares[25]]).toEqual([{ place: 1, asks: "A" }, { place: 26, asks: "Z" }]);
});

describe("fillSquares", () => {
  const read = (id: string, title: string) => ({ id, title, bookId: `book-${id}`, coverUrl: null });
  const reads = [read("r1", "Dune"), read("r2", "Dracula"), read("r3", "Emma")];

  it("puts in the first book finished that fits, and leaves the rest open", () => {
    const squares = [{ place: 3, asks: "C" }, { place: 4, asks: "D" }, { place: 5, asks: "E" }];
    expect(fillSquares("ALPHABET", squares, reads).map((one) => [one.asks, one.read?.title])).toEqual([["C", undefined], ["D", "Dune"], ["E", "Emma"]]);
  });

  it("never puts one read in two squares", () => {
    const twice = [{ place: 1, asks: "D" }, { place: 2, asks: "D" }, { place: 3, asks: "D" }];
    expect(fillSquares("ALPHABET", twice, reads).map((one) => one.read?.id)).toEqual(["r1", "r2", undefined]);
  });
});

describe("pickSome", () => {
  it("picks by chance, each once, and no more than there are", () => {
    expect(pickSome(["a", "b", "c", "d"], 3, (below) => below - 1)).toEqual(["d", "c", "b"]);
    expect(pickSome(["a", "b"], 5, () => 0)).toEqual(["a", "b"]);
    expect(pickSome([], 5, () => 0)).toEqual([]);
  });
});
