import { expect, it } from "vitest";
import { ChallengeKind } from "@/generated/prisma/enums";
import { CHALLENGES } from "@/lib/challenge-kinds";
import { CHALLENGE_LINES, hasLineLeft } from "@/server/challenges/challenge-lines.rules";

const tropes = (count: number) => Array.from({ length: count }, () => ({ kind: ChallengeKind.TROPES }));

it("has room until every line is used, each kind's own included", () => {
  const most = CHALLENGE_LINES - CHALLENGES.length;
  for (const kind of ["TROPES", "BINGO", "CUSTOM"] as const) {
    expect(hasLineLeft(tropes(most - 1), kind)).toBe(true);
    expect(hasLineLeft(tropes(most), kind)).toBe(false);
  }
});

it("always has the line of those once a year, which take none more once started", () => {
  expect(hasLineLeft(tropes(12), "ALPHABET")).toBe(true);
  expect(hasLineLeft([...tropes(11), { kind: "ALPHABET" }, { kind: "AUTHORS" }, { kind: "GENRES" }], "BINGO")).toBe(true);
});
