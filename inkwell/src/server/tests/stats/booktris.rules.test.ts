import { describe, expect, it } from "vitest";
import { BOARD_COLUMNS, BOARD_ROWS, booktris, PIECES, pieceKind } from "@/server/stats/booktris.rules";
import type { Booktris } from "@/types/booktris.type";

const GENRES = ["A", "B", "C", "D", "E", "F", "G", "H"];
const mosaic = (...genres: (string | null)[]) => ({
  genres: GENRES,
  squares: genres.map((genre, index) => ({ id: `r${index}`, genre, bands: { month: 0, days: 0, pages: 0, genre: 0 }, book: { id: `b${index}`, title: `Book ${index}` }, days: 1, pages: 90 })),
});
const taken = ({ pieces }: Booktris) => pieces.flatMap(({ cells }) => cells.map(([column, row]) => row * BOARD_COLUMNS + column));
const MIX = ["A", "A", "B", "A", "C", null, "A", "D", "B", "E", "A", "F", "G", "C", "H"];

const gapsIn = (board: Booktris) => {
  const cells = new Set(taken(board));
  return [...cells].filter((cell) => {
    const below = cell + BOARD_COLUMNS;
    return below < BOARD_COLUMNS * BOARD_ROWS && !cells.has(below);
  }).length;
};

describe("booktris", () => {
  it("has the last piece for any genre past the seventh, and for none", () => {
    expect(["A", "G", "H", "Z", null].map((genre) => pieceKind(genre, GENRES))).toEqual([0, 6, 7, 7, 7]);
  });

  it("is empty without books, and drops the first to the floor", () => {
    expect(booktris(mosaic())).toEqual({ pieces: [], isDone: false, done: 0 });
    const { pieces, isDone } = booktris(mosaic("B"));
    expect(pieces[0].cells.every(([, row]) => row === BOARD_ROWS - 1)).toBe(true);
    expect(isDone).toBe(false);
  });

  it("keeps a full row", () => {
    const { pieces } = booktris(mosaic("B", "B", "B"));
    expect(pieces).toHaveLength(3);
    expect(new Set(taken(booktris(mosaic("B", "B", "B")))).size).toBe(BOARD_COLUMNS);
  });

  it("stacks up to the top, then starts an empty board with the next book", () => {
    const books = (count: number) => mosaic(...Array.from({ length: count }, (_, index) => MIX[(index * 7) % MIX.length]));
    // Past the first stack, so the board only has the books after it.
    const last = 100 - booktris(books(100)).pieces.length;
    const full = booktris(books(last));
    expect(full.pieces).toHaveLength(last);
    expect(full.done).toBe(1);
    expect(taken(full).length).toBeGreaterThan(BOARD_COLUMNS * BOARD_ROWS * 0.9);
    expect(gapsIn(full)).toBe(0);
    const next = booktris(books(last + 1));
    expect(next).toMatchObject({ isDone: false, done: 1 });
    expect(next.pieces.map(({ read }) => read.id)).toEqual([`r${last}`]);
  });

  it.each([...GENRES, "all"])("has every square in a place of its own, for %s", (genre) => {
    for (const count of [40, 150]) {
      const genres = Array.from({ length: count }, (_, index) => (genre === "all" ? GENRES[(index * 5 + (index % 7)) % 8] : genre));
      const board = booktris(mosaic(...genres));
      const cells = taken(board);
      expect(new Set(cells).size).toBe(cells.length);
      expect(board.pieces.every(({ kind, cells: its }) => its.length === PIECES[kind].length)).toBe(true);
      expect(board.pieces.flatMap(({ cells: its }) => its).every(([column, row]) => column >= 0 && column < BOARD_COLUMNS && row >= 0 && row < BOARD_ROWS)).toBe(true);
    }
  });

  it("leaves no gaps, whichever genre is read the most", () => {
    for (const shift of [0, 1, 2, 3, 4, 5]) {
      const genres = Array.from({ length: 70 }, (_, index) => GENRES[(((index * 7) % 15) % (3 + (index % 4)) + shift) % 8]);
      expect(gapsIn(booktris(mosaic(...genres)))).toBe(0);
    }
    for (const genre of ["A", "B", "C", "D"]) expect(gapsIn(booktris(mosaic(...Array(70).fill(genre))))).toBe(0);
  });

  it("gives the same board for the same books, and without one once it's removed", () => {
    const genres = ["A", "B", "D", "F", "G"];
    expect(booktris(mosaic(...genres))).toEqual(booktris(mosaic(...genres)));
    const all = mosaic(...genres);
    const board = booktris({ ...all, squares: all.squares.filter(({ id }) => id !== "r2") });
    expect(board.pieces.map(({ read }) => read.id)).toEqual(["r0", "r1", "r3", "r4"]);
  });
});
