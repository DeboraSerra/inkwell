import type { Matrix, MatrixBook, MatrixChoice, MatrixPair, MatrixPlace, StoredMatrixChoice } from "@/types/matrix.type";

// The book matrix (Phase 11h3): the books of a year's months, each against every other.
// A month stands for its book. Pure functions with no I/O.

// Every pair, in the order of the staircase: each month's row, from the first.
export function matrixPairs(months: readonly number[]): MatrixPair[] {
  const ordered = [...months].sort((a, b) => a - b);
  return ordered.flatMap((later, row) => ordered.slice(0, row).map((earlier): MatrixPair => [earlier, later]));
}

const winsAmong = (month: number, months: readonly number[], choices: readonly MatrixChoice[]) =>
  choices.filter(({ pair, winner }) => winner === month && pair.every((one) => months.includes(one))).length;

// Months in groups from most wins to fewest, counting only the pairs between them. A tie
// is settled the same way among those in it, until nothing tells them apart.
function groupByWins(months: readonly number[], choices: readonly MatrixChoice[]): number[][] {
  const wins = new Map(months.map((month) => [month, winsAmong(month, months, choices)]));
  const counts = [...new Set(wins.values())].sort((a, b) => b - a);
  if (counts.length <= 1) return months.length > 0 ? [[...months]] : [];
  return counts.flatMap((count) => groupByWins(months.filter((month) => wins.get(month) === count), choices));
}

// The books from first to last, with their wins so far. After a shared place, the next is
// as far down as there are books before it.
export function matrixPlaces(months: readonly number[], choices: readonly MatrixChoice[]): MatrixPlace[] {
  const ordered = [...months].sort((a, b) => a - b);
  let before = 0;
  return groupByWins(ordered, choices).flatMap((group) => {
    const place = before + 1;
    before += group.length;
    return group.map((month) => ({ month, wins: winsAmong(month, ordered, choices), place }));
  });
}

export const toStoredChoice = (likedReadId: string, otherReadId: string): StoredMatrixChoice =>
  likedReadId < otherReadId
    ? { firstReadId: likedReadId, secondReadId: otherReadId, isFirstLiked: true }
    : { firstReadId: otherReadId, secondReadId: likedReadId, isFirstLiked: false };

// The choices between books that are still those of their months. The others stay stored,
// so they count again if the book comes back.
export function matrixChoices(books: readonly MatrixBook[], stored: readonly StoredMatrixChoice[]): MatrixChoice[] {
  const months = new Map(books.map(({ month, book }) => [book.readId, month]));
  return stored.flatMap(({ firstReadId, secondReadId, isFirstLiked }) => {
    const [first, second] = [months.get(firstReadId), months.get(secondReadId)];
    if (first === undefined || second === undefined) return [];
    return [{ pair: first < second ? [first, second] : [second, first], winner: isFirstLiked ? first : second }];
  });
}

// Whether the year has its winner: one book alone in first place, with every pair chosen
// and no more books to come, as every month has one or the year is over.
export function hasWinner({ books, choices, places }: Matrix, year: number, today: string) {
  const isWhole = books.length === 12 || Number(today.slice(0, 4)) > year;
  const areAllChosen = choices.length > 0 && choices.length === matrixPairs(books.map(({ month }) => month)).length;
  return isWhole && areAllChosen && places.filter(({ place }) => place === 1).length === 1;
}
