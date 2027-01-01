import { expect, it } from "vitest";
import { exampleJournal, examplePages, exampleReads } from "@/lib/example-journal";
import { PROMPTS } from "@/server/challenges/bingo.rules";
import { EPITAPH_MAX } from "@/server/graveyard/graveyard.rules";
import { hasWinner } from "@/server/matrix/matrix.rules";
import { booktris } from "@/server/stats/booktris.rules";
import { mosaicFinale } from "@/server/stats/mosaic.rules";

const YEAR = 2025;
const journal = exampleJournal(YEAR);

it("has each of its pages once, outside anyone's journal", () => {
  const paths = examplePages(YEAR).map(({ path }) => path);
  expect(new Set(paths).size).toBe(paths.length);
  expect(paths.every((path) => path.startsWith("#journal"))).toBe(true);
});

it("fits its books in the year, leap or not", () => {
  const reads = exampleReads();
  expect(new Set(reads.map(({ title }) => title)).size).toBe(reads.length);
  expect(reads.at(-1)?.last).toBeLessThan(365);
  expect(reads.at(-1)?.last).toBeGreaterThan(350);
});

it("has its celebrations to play", () => {
  const { mosaic, yearGoal, matrix, bingo, genres } = journal;
  expect(mosaicFinale(mosaic.squares.length, mosaic.squares.length, yearGoal)).toBe("confetti");
  expect(booktris(mosaic)).toMatchObject({ isDone: true, done: 1 });
  expect(hasWinner(matrix, YEAR, "2026-01-01")).toBe(true);
  expect(bingo.filled).toBe(24);
  expect(genres.filled).toBe(10);
});

it.each([2024, 2025, 2026, 2027])("picks a book for every month of %i, finished in it", (year) => {
  expect(exampleJournal(year).favorites.filter(({ pick }) => !pick)).toEqual([]);
});

it("only asks what the app's bingo does, each of a book of its own", () => {
  const known = PROMPTS.map(({ asks }) => asks);
  expect(journal.bingo.squares.filter(({ asks }) => !known.includes(asks))).toEqual([]);
  expect(new Set(journal.bingo.squares.map(({ read }) => read?.id)).size).toBe(24);
});

it("writes epitaphs that fit their stones", () => {
  expect(journal.graves.filter(({ epitaph }) => (epitaph?.length ?? 0) > EPITAPH_MAX)).toEqual([]);
});
