// Booktris in a year's notebook (F29): each finished read is a piece that falls into place
// by itself, onto a stack with no gaps that grows to the top. Pure, and shared with the page: the same reads always
// give the same board, so nothing is stored.
import type { BoardRows, Booktris, Cell, FallenPiece, StackingWay } from "@/types/booktris.type";
import type { Mosaic } from "@/types/stats.type";

// An even number of columns, so a year of a single genre can fill the board too.
export const BOARD_COLUMNS = 12;
export const BOARD_ROWS = 30;

// The pieces of the picture the user chose. The ones that stack best are first, for the
// genres read the most, and the last is for any other genre.
export const PIECES: readonly (readonly Cell[])[] = [
  [[2, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]],
];
const OTHER = PIECES.length - 1;

// The genres with a piece of their own: the mosaic's first ones.
export const pieceGenres = (genres: readonly string[]) =>
  genres.slice(0, OTHER);

export function pieceKind(genre: string | null, genres: readonly string[]) {
  const kind = genre ? pieceGenres(genres).indexOf(genre) : -1;
  return kind === -1 ? OTHER : kind;
}

const turned = (cells: readonly Cell[]): Cell[] => {
  const height = Math.max(...cells.map(([, row]) => row));
  return cells.map(([column, row]) => [height - row, column]);
};

// Each piece's four turns, without those that look the same.
const TURNS = PIECES.map((piece) => {
  const turns = new Map<string, readonly Cell[]>();
  let cells = piece;
  for (let turn = 0; turn < 4; turn++) {
    const look = cells
      .map(([column, row]) => row * 10 + column)
      .sort((a, b) => a - b)
      .join();
    if (!turns.has(look)) turns.set(look, cells);
    cells = turned(cells);
  }
  return [...turns.values()];
});

// How much worse a gap, a step between two columns, and a higher stack make it.
const WEIGHTS = { gap: 3, step: 0.35, height: 0.5 };

// How many ways of stacking the books so far are kept, since the best one may only show
// some books later. Enough for no gaps in nearly any year, in a few hundredths of a second.
const WAYS = 16;

const COLUMNS = Array.from({ length: BOARD_COLUMNS }, (_, column) => column);
const EMPTY: StackingWay = { rows: Array(BOARD_ROWS).fill(0), places: [], cost: 0 };

const isTaken = (rows: BoardRows, column: number, row: number) => ((rows[row] >> column) & 1) === 1;

// How bad a stack is: the gaps under its squares, how uneven its top is, and its height.
function costOf(rows: BoardRows) {
  let gaps = 0;
  const heights = COLUMNS.map((column) => {
    const top = rows.findIndex((_, row) => isTaken(rows, column, row));
    if (top === -1) return 0;
    for (let row = top; row < BOARD_ROWS; row++) if (!isTaken(rows, column, row)) gaps++;
    return BOARD_ROWS - top;
  });
  const steps = heights.slice(1).reduce((sum, height, index) => sum + Math.abs(height - heights[index]), 0);
  return gaps * WEIGHTS.gap + steps * WEIGHTS.step + Math.max(...heights) * WEIGHTS.height;
}

// Every place a piece can come to rest in: dropped from over the stack, and slid to the
// sides on its way, so it also gets in under another.
function landings(kind: number, rows: BoardRows): Cell[][] {
  const top = rows.findIndex((row) => row !== 0);
  return TURNS[kind].flatMap((turn) => {
    const width = Math.max(...turn.map(([column]) => column)) + 1;
    const height = Math.max(...turn.map(([, row]) => row)) + 1;
    const masks = Array.from({ length: height }, (_, it) => turn.reduce((mask, [column, row]) => (row === it ? mask | (1 << column) : mask), 0));
    const fits = (left: number, down: number) =>
      left >= 0 && left + width <= BOARD_COLUMNS && down + height <= BOARD_ROWS && masks.every((mask, row) => (rows[down + row] & (mask << left)) === 0);
    const start = Math.max(0, (top === -1 ? BOARD_ROWS : top) - height);
    const ahead = COLUMNS.filter((left) => fits(left, start)).map((left): Cell => [left, start]);
    const seen = new Set(ahead.map(([left, down]) => down * BOARD_COLUMNS + left));
    const found: Cell[][] = [];
    for (let next = ahead.pop(); next; next = ahead.pop()) {
      const [left, down] = next;
      if (!fits(left, down + 1)) found.push(turn.map(([column, row]) => [column + left, row + down]));
      for (const [column, row] of [[left - 1, down], [left + 1, down], [left, down + 1]]) {
        const place = row * BOARD_COLUMNS + column;
        if (!fits(column, row) || seen.has(place)) continue;
        seen.add(place);
        ahead.push([column, row]);
      }
    }
    return found;
  });
}

// The best ways of stacking one more piece, on top of the best ones so far.
function withPiece(ways: readonly StackingWay[], kind: number): StackingWay[] {
  const next = new Map<string, StackingWay>();
  for (const { rows, places } of ways) {
    for (const cells of landings(kind, rows)) {
      const after = [...rows];
      for (const [column, row] of cells) after[row] |= 1 << column;
      const look = after.join();
      if (!next.has(look)) next.set(look, { rows: after, places: [...places, cells], cost: costOf(after) });
    }
  }
  return [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, WAYS);
}

// A stack is done once it reaches the top: a piece of some genre has no room left. So
// until then the next book fits, whichever its genre.
const isStackDone = ({ rows }: StackingWay) => rows.slice(0, 4).some((row) => row !== 0) && PIECES.some((_, kind) => landings(kind, rows).length === 0);

// The board once every read of the year has fallen, in the order they ended. A stack that's
// done stays until the next read, which starts an empty board. A new read can move some of
// the pieces before it, to leave no gaps.
export function booktris({ genres, squares }: Mosaic): Booktris {
  let ways = [EMPTY];
  let start = 0;
  let isDone = false;
  let done = 0;
  squares.forEach(({ genre }, index) => {
    if (isDone) {
      ways = [EMPTY];
      start = index;
    }
    ways = withPiece(ways, pieceKind(genre, genres));
    isDone = isStackDone(ways[0]);
    if (isDone) done++;
  });
  const pieces = squares.slice(start).map((read, index): FallenPiece => ({ read, kind: pieceKind(read.genre, genres), cells: [...ways[0].places[index]] }));
  return { pieces, isDone, done };
}
