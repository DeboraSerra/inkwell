import { ChallengeKind } from "@/generated/prisma/enums";
import { challengePage, challengeTabs } from "@/lib/challenge-kinds";
import type { Challenge, ChallengeBook, FittingSquare, OpenChallenge } from "@/types/challenges.type";
import { fits } from "./challenge.rules";

// The dashboard's challenges (F36): those of these kinds with empty squares. Named and
// numbered among all of the year's, as in the journal. Pure functions with no I/O.
export function openChallenges(challenges: readonly Challenge[], kinds: readonly ChallengeKind[]): OpenChallenge[] {
  const names = challengeTabs(challenges);
  return challenges.flatMap(({ id, kind, genre, filled, squares }, index) =>
    kinds.includes(kind) && filled < squares.length
      ? {
          id,
          kind,
          genre,
          name: names[index],
          page: challengePage(index + 1),
          filled,
          total: squares.length,
          books: squares.flatMap(({ place, asks, read }) => (read ? { id: read.bookId, title: read.title, coverUrl: read.coverUrl, place, asks } : [])),
          left: squares.flatMap(({ place, asks, read }) => (read ? [] : { place, asks })),
        }
      : [],
  );
}

// A custom challenge's free text can't be checked, so no book is known to fit it.
const CHECKED_KINDS = Object.values(ChallengeKind).filter((kind) => kind !== "CUSTOM");

// Those a book can be found for (F37).
export const challengesToFill = (challenges: readonly Challenge[]) => openChallenges(challenges, CHECKED_KINDS);

// The empty squares of a year that these books fit, the first on each challenge, by book.
// One that's already on a challenge can't fill another of its squares, nor be on two bingos.
export function fittingSquares(challenges: readonly Challenge[], year: number, books: readonly { id: string; book: ChallengeBook }[]): Map<string, FittingSquare[]> {
  const booksOn = (isOn: (challenge: Challenge) => boolean) =>
    new Set(challenges.filter(isOn).flatMap(({ squares }) => squares.flatMap(({ read }) => read?.bookId ?? [])));
  const open = challengesToFill(challenges).map((one) => ({
    ...one,
    used: booksOn(({ id, kind }) => (one.kind === "BINGO" ? kind === "BINGO" : id === one.id)),
  }));
  return new Map(
    books.flatMap(({ id: bookId, book }): [string, FittingSquare[]][] => {
      const squares = open.flatMap(({ id, kind, genre, name, page, left, used }) => {
        const square = used.has(bookId) ? undefined : left.find(({ asks }) => fits({ kind, genre }, asks, book));
        return square ? [{ id, name, page, year, asks: square.asks }] : [];
      });
      return squares.length > 0 ? [[bookId, squares]] : [];
    }),
  );
}
