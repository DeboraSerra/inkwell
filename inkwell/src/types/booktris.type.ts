import type { MosaicSquare } from "./stats.type";

// A square of a piece or of the board: its column, and its row from the top.
export type Cell = readonly [column: number, row: number];

// A finished read's piece, where it landed.
export type FallenPiece = { read: MosaicSquare; kind: number; cells: Cell[] };

// A year's board: the pieces on it, in the order they fell, whether its stack is done, and
// how many the year has done, that one included.
export type Booktris = { pieces: FallenPiece[]; isDone: boolean; done: number };

// The board's rows from the top, each with a bit for every square taken.
export type BoardRows = readonly number[];

// One way of stacking the books so far: where each one's piece is, and how bad it is.
export type StackingWay = { rows: BoardRows; places: readonly (readonly Cell[])[]; cost: number };
