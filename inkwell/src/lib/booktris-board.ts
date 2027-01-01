import { BOARD_COLUMNS, BOARD_ROWS } from "@/server/stats/booktris.rules";
import type { Cell } from "@/types/booktris.type";

const share = (part: number, of: number) => `${(part / of) * 100}%`;

// Where a piece's button is on the board, and the shape it's cut to: around each square in
// turn, from the same corner.
export function pieceOutline(cells: readonly Cell[]) {
  const left = Math.min(...cells.map(([column]) => column));
  const top = Math.min(...cells.map(([, row]) => row));
  const width = Math.max(...cells.map(([column]) => column)) + 1 - left;
  const height = Math.max(...cells.map(([, row]) => row)) + 1 - top;
  const corner = (column: number, row: number) => `${share(column - left, width)} ${share(row - top, height)}`;
  const points = cells.flatMap(([column, row]) => [
    "0% 0%",
    corner(column, row),
    corner(column + 1, row),
    corner(column + 1, row + 1),
    corner(column, row + 1),
    corner(column, row),
  ]);
  return {
    box: { left: share(left, BOARD_COLUMNS), top: share(top, BOARD_ROWS), width: share(width, BOARD_COLUMNS), height: share(height, BOARD_ROWS) },
    shape: `polygon(${points.join(", ")}, 0% 0%)`,
  };
}

// The piece a key goes to, in the order they fell. Undefined for a key that isn't for moving.
export function pieceAfterKey(from: number, count: number, key: string): number | undefined {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return Math.min(from + 1, count - 1);
    case "ArrowLeft":
    case "ArrowUp":
      return Math.max(from - 1, 0);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return undefined;
  }
}
