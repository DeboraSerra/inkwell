import { toast } from "@/components/ui/toast";
import { booksOf, nextPair, samePair, withAnswers } from "@/lib/matrix-pairs";
import { chooseBook } from "@/server/matrix/matrix.controller";
import { matrixPairs } from "@/server/matrix/matrix.rules";
import type { ChooseBookResult, Matrix, MatrixChoice, MatrixPair } from "@/types/matrix.type";
import { useState } from "react";

// Asks about a pair, then goes through those not chosen yet (11h5). The next is asked at
// once while a choice is saved, and a pair whose choice couldn't be saved is asked about
// again. `onDone` is called with the last one, or once `first` is changed when every pair
// is already chosen.
export function usePairAfterPair(year: number, matrix: Matrix, first: MatrixPair, onDone: () => void) {
  const [answers, setAnswers] = useState<MatrixChoice[]>([]);
  const [asked, setAsked] = useState<MatrixPair[]>([]);
  const [skipped, setSkipped] = useState<MatrixPair[]>([]);
  // How many pairs back from the one to ask about next.
  const [back, setBack] = useState(0);
  const [isOnlyChange] = useState(matrix.choices.length === matrixPairs(matrix.books.map(({ month }) => month)).length);

  const months = matrix.books.map(({ month }) => month);
  const choices = withAnswers(matrix.choices, answers);
  const winnerOf = (pair: MatrixPair) => choices.find((choice) => samePair(choice.pair, pair))?.winner;
  const left = matrixPairs(months).filter((pair) => winnerOf(pair) === undefined);
  const next = asked.length === 0 ? first : nextPair(left, asked, skipped);
  const pair = back > 0 ? asked[asked.length - back] : next;
  const winner = pair && winnerOf(pair);

  const goOn = (from: MatrixPair) => {
    if (back > 0) setBack(back - 1);
    else setAsked([...asked, from]);
  };

  const choose = async (month: number) => {
    if (!pair) return;
    const isLast = left.every((one) => samePair(one, pair));
    if (isLast) onDone();
    else goOn(pair);
    if (month === winner) return;
    const books = booksOf(matrix, pair);
    const liked = books.find((one) => one.month === month);
    const other = books.find((one) => one.month !== month);
    if (!liked || !other) return;
    const answer: MatrixChoice = { pair, winner: month };
    // The last pair stays as it is while the dialog closes.
    if (!isLast) setAnswers((now) => withAnswers(now, [answer]));
    const { error }: ChooseBookResult = await chooseBook(year, liked.book.readId, other.book.readId).catch(() => ({ error: "The book couldn't be chosen. Try again." }));
    if (!error) return;
    toast.add({ description: error, type: "error" });
    setAnswers((now) => now.filter((one) => one !== answer));
  };

  const skip = () => {
    if (!pair) return;
    goOn(pair);
    if (winner === undefined) setSkipped([...skipped.filter((one) => !samePair(one, pair)), pair]);
  };

  return {
    pair,
    winner,
    left: left.length,
    isOnlyChange,
    // The only one left would just be asked about again.
    canSkip: back > 0 || left.some((one) => !pair || !samePair(one, pair)),
    canGoBack: back < asked.length,
    choose,
    skip,
    goBack: () => setBack(back + 1),
  };
}
