import { expect, it } from "vitest";
import { challengeName, challengeNumbers } from "@/lib/challenge-kinds";

const alphabet = { kind: "ALPHABET" as const, genre: "" };
const trope = (genre: string) => ({ kind: "TROPES" as const, genre });

it("names a trope challenge after its genre", () => {
  expect([alphabet, trope("Romance")].map(challengeName)).toEqual(["Alphabet challenge", "Romance trope challenge"]);
});

it("numbers only the trope challenges, among themselves", () => {
  expect(challengeNumbers([alphabet, trope("Romance"), trope("Fantasy")])).toEqual([undefined, 1, 2]);
  expect(challengeNumbers([trope("Horror")])).toEqual([1]);
  expect(challengeNumbers([alphabet])).toEqual([undefined]);
  const bingo = { kind: "BINGO" as const, genre: "" };
  expect(challengeNumbers([trope("Horror"), bingo])).toEqual([1, undefined]);
  expect(challengeNumbers([trope("Horror"), bingo, bingo])).toEqual([1, 1, 2]);
});

it("calls a custom challenge what the reader did, without a number", () => {
  const custom = { kind: "CUSTOM" as const, genre: "", name: "My summer" };
  expect(challengeName(custom)).toBe("My summer");
  expect(challengeNumbers([custom, custom])).toEqual([undefined, undefined]);
});
