import { matrixPairs } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixChoice, MatrixPair } from "@/types/matrix.type";

export const samePair = (one: MatrixPair, other: MatrixPair) => one[0] === other[0] && one[1] === other[1];

const isIn = (pairs: readonly MatrixPair[], pair: MatrixPair) => pairs.some((one) => samePair(one, pair));

// The matrix's choices with those just made, which replace the ones they change.
export const withAnswers = (choices: readonly MatrixChoice[], answers: readonly MatrixChoice[]) => [
  ...choices.filter(({ pair }) => !isIn(answers.map((answer) => answer.pair), pair)),
  ...answers,
];

// Which pair to ask about after those in `asked` (11h5): the one whose books were asked
// about longest ago, so the same book doesn't come up time after time. Skipped pairs wait
// for the others, then come back in the order they were skipped.
export function nextPair(left: readonly MatrixPair[], asked: readonly MatrixPair[], skipped: readonly MatrixPair[]): MatrixPair | undefined {
  const lastAsked = (month: number) => asked.findLastIndex((pair) => pair.includes(month));
  const recency = (pair: MatrixPair) => pair.map(lastAsked).sort((a, b) => b - a);
  const [next] = left
    .filter((pair) => !isIn(skipped, pair))
    .map((pair) => ({ pair, last: recency(pair) }))
    .sort((one, other) => one.last[0] - other.last[0] || one.last[1] - other.last[1]);
  return next?.pair ?? skipped.find((pair) => isIn(left, pair));
}

export const booksOf = ({ books }: Matrix, pair: MatrixPair) => books.filter(({ month }) => pair.includes(month));

// Whether the year has its winner: one book alone in first place, with every pair chosen
// and no more books to come, as every month has one or the year is over.
export function hasWinner({ books, choices, places }: Matrix, year: number, today: string) {
  const isWhole = books.length === 12 || Number(today.slice(0, 4)) > year;
  const areAllChosen = choices.length > 0 && choices.length === matrixPairs(books.map(({ month }) => month)).length;
  return isWhole && areAllChosen && places.filter(({ place }) => place === 1).length === 1;
}
