import type { Matrix, MatrixPair } from "@/types/matrix.type";
import { MONTHS } from "./month-names";

// A month's colors, from 1: its square's and its text's.
export const monthColors = (month: number) => ({
  backgroundColor: `var(--matrix-month-${month})`,
  color: `var(--matrix-text-${month})`,
});

// Every square that can be opened, by row: each pair, and each month's own, which is that
// month twice.
export const matrixSquares = (months: readonly number[]): MatrixPair[] =>
  months.flatMap((later) => months.filter((month) => month <= later).map((earlier): MatrixPair => [earlier, later]));

export const winnerOf = ({ choices }: Matrix, [earlier, later]: MatrixPair) =>
  choices.find(({ pair }) => pair[0] === earlier && pair[1] === later)?.winner;

// Such as "January, Dune, or March, Emma: March", or "March: Emma" for a month's own.
export function pairLabel(matrix: Matrix, pair: MatrixPair) {
  const titleOf = (month: number) => matrix.books.find((one) => one.month === month)?.book.title;
  if (pair[0] === pair[1]) return `${MONTHS[pair[0] - 1]}: ${titleOf(pair[0])}`;
  const nameOf = (month: number) => `${MONTHS[month - 1]}, ${titleOf(month)}`;
  const winner = winnerOf(matrix, pair);
  return `${nameOf(pair[0])}, or ${nameOf(pair[1])}: ${winner ? MONTHS[winner - 1] : "not chosen yet"}`;
}

// The square a key goes to from another, over the months without a book. The same one at
// an edge, and undefined for a key that isn't for moving.
export function pairAfterKey([earlier, later]: MatrixPair, months: readonly number[], key: string): MatrixPair | undefined {
  const row = months.filter((month) => month <= later);
  const column = months.filter((month) => month >= earlier);
  switch (key) {
    case "ArrowRight":
      return [row.find((month) => month > earlier) ?? earlier, later];
    case "ArrowLeft":
      return [row.findLast((month) => month < earlier) ?? earlier, later];
    case "ArrowDown":
      return [earlier, column.find((month) => month > later) ?? later];
    case "ArrowUp":
      return [earlier, column.findLast((month) => month < later) ?? later];
    case "Home":
      return [row[0], later];
    case "End":
      return [row[row.length - 1], later];
    default:
      return undefined;
  }
}
