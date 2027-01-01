import type { DiceBook, DiceChallenge } from "@/types/librarian.type";

// A die needs two.
export const canRollFor = ({ books }: DiceChallenge) => books.length >= 2;

// The challenges these books fit, in the order of their pages in the journal.
export function diceChallenges(books: readonly DiceBook[]): DiceChallenge[] {
  const squares = new Map(books.flatMap(({ fits }) => fits).map((square) => [square.id, square]));
  return [...squares.values()]
    .toSorted((a, b) => a.page - b.page)
    .map(({ id, name }) => ({ id, name, books: books.filter(({ fits }) => fits.some((square) => square.id === id)) }));
}
