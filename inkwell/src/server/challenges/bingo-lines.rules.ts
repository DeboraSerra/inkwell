import type { BingoLine, ChallengeSquare } from "@/types/challenges.type";
import { FREE_PLACE } from "./bingo.rules";

// The lines of a bingo card (Phase 11g5). Pure functions with no I/O.

const SIDE = [0, 1, 2, 3, 4];
const placeAt = (row: number, column: number) => row * SIDE.length + column + 1;

const LINES: readonly BingoLine[] = [
  ...SIDE.map((row) => ({ id: `row-${row + 1}`, name: `row ${row + 1}`, places: SIDE.map((column) => placeAt(row, column)) })),
  ...SIDE.map((column) => ({ id: `column-${column + 1}`, name: `column ${column + 1}`, places: SIDE.map((row) => placeAt(row, column)) })),
  { id: "diagonal-down", name: "the diagonal from the top left", places: SIDE.map((one) => placeAt(one, one)) },
  { id: "diagonal-up", name: "the diagonal from the bottom left", places: SIDE.map((one) => placeAt(SIDE.length - 1 - one, one)) },
];

// Those whose five squares all have a book. The free one counts as having one.
export function madeLines(squares: readonly ChallengeSquare[]): BingoLine[] {
  const filled = new Set([FREE_PLACE, ...squares.filter(({ read }) => read).map(({ place }) => place)]);
  return LINES.filter(({ places }) => places.every((place) => filled.has(place)));
}
