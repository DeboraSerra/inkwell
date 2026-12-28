import { describe, expect, it } from "vitest";
import { fillSquares, newSquares, titleLetter } from "@/server/challenges/challenge.rules";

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
  const read = (id: string, title: string) => ({ id, title });
  const dune = read("r1", "Dune");
  const dracula = read("r2", "Dracula");
  const emma = read("r3", "Emma");
  const square = (asks: string, readId: string | null = null, keptEmpty = false) => ({ place: asks.charCodeAt(0) - 64, asks, readId, keptEmpty });
  const fill = (...squares: ReturnType<typeof square>[]) =>
    fillSquares("ALPHABET", squares, [dune, dracula, emma]).map((one) => [one.asks, one.read?.title, one.isChosen]);

  it("puts in the first book finished that fits, and leaves the rest open", () => {
    expect(fill(square("C"), square("D"), square("E"))).toEqual([["C", undefined, false], ["D", "Dune", false], ["E", "Emma", false]]);
  });

  it("keeps the reader's choice, and the squares they emptied", () => {
    expect(fill(square("D", "r2"), square("E", null, true))).toEqual([["D", "Dracula", true], ["E", undefined, false]]);
  });

  it("fills by itself again when the chosen read is gone or left the year", () => {
    expect(fill(square("D", "gone"))).toEqual([["D", "Dune", false]]);
  });

  it("never puts one read in two squares", () => {
    const twice = [square("D"), { ...square("D"), place: 5 }, { ...square("D"), place: 6 }];
    expect(fillSquares("ALPHABET", twice, [dune, dracula]).map((one) => one.read?.id)).toEqual(["r1", "r2", undefined]);
    expect(fillSquares("ALPHABET", [twice[0], { ...twice[1], readId: "r1" }], [dune]).map((one) => one.read?.id)).toEqual([undefined, "r1"]);
  });
});
