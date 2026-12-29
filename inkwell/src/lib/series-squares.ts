import type { SquareChoice } from "@/types/series.type";

const inOrder = (choices: SquareChoice[]) => choices.toSorted((a, b) => a.square - b.square);

// Puts a book in the first empty square, which can be one after the last.
export function addToSquares(choices: readonly SquareChoice[], bookId: string): SquareChoice[] {
  const used = new Set(choices.map(({ square }) => square));
  let square = 1;
  while (used.has(square)) square++;
  return inOrder([...choices, { square, bookId }]);
}

// Moves the books into the first squares, in the same order.
export const closeGaps = (choices: SquareChoice[]): SquareChoice[] =>
  inOrder(choices).map((choice, index) => ({ ...choice, square: index + 1 }));

// Moves a book to another square, and those between make room, empty ones too.
export function moveToSquare(choices: readonly SquareChoice[], bookId: string, square: number): SquareChoice[] {
  const from = choices.find((choice) => choice.bookId === bookId)?.square;
  if (from === undefined) return [...choices];
  return inOrder(
    choices.map((choice) => {
      if (choice.bookId === bookId) return { ...choice, square };
      if (choice.square > from && choice.square <= square) return { ...choice, square: choice.square - 1 };
      if (choice.square < from && choice.square >= square) return { ...choice, square: choice.square + 1 };
      return choice;
    }),
  );
}
