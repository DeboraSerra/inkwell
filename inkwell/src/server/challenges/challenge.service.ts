import "server-only";
import { randomInt } from "node:crypto";
import type { ChallengeKind, ChallengeLook } from "@/generated/prisma/enums";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { goalYear } from "@/server/goals/goal.rules";
import { getJournalYears } from "@/server/stats/stats.service";
import type { ListedBook } from "@/types/books.type";
import type { Challenge, ChallengeRead } from "@/types/challenges.type";
import * as challengeModel from "./challenge.model";
import { fillSquares, fits, newSquares, pickSome, SUGGESTIONS } from "./challenge.rules";

const GONE = "That challenge isn't in your journal anymore. Reload the page.";

async function listReads(userId: string, year: number): Promise<ChallengeRead[]> {
  const { startDate, endDate } = goalYear(year);
  const reads = await challengeModel.listFinishedReads(userId, startDate, endDate);
  return reads.map(({ id, userBook }) => ({
    id,
    bookId: userBook.id,
    title: userBook.book.title,
    coverUrl: userBook.coverUrl ?? userBook.book.coverUrl,
  }));
}

// A year's challenges, with the reads that fill their squares. A read can be in
// several challenges.
export async function getChallenges(userId: string, year: number): Promise<Challenge[]> {
  const [challenges, reads] = await Promise.all([challengeModel.listChallenges(userId, year), listReads(userId, year)]);
  return challenges.map(({ id, kind, look, squares: stored }) => {
    const squares = fillSquares(kind, stored, reads);
    return { id, kind, look, squares, filled: squares.filter(({ read }) => read).length };
  });
}

export async function getStartedKinds(userId: string, year: number): Promise<ChallengeKind[]> {
  return (await challengeModel.listStartedKinds(userId, year)).map(({ kind }) => kind);
}

// It shows the covers at first. Says its place among the year's challenges, from 1.
export async function startChallenge(userId: string, year: number, kind: ChallengeKind): Promise<number> {
  if (!(await getJournalYears(userId)).includes(year)) throw new NotFoundError("There's no journal for that year.");
  const created = await transaction((tx) => challengeModel.createChallenge(userId, { year, kind }, newSquares(kind), tx));
  if (!created) throw new ValidationError("You already have this challenge this year.");
  return (await getStartedKinds(userId, year)).indexOf(kind) + 1;
}

// A few books of the reader's TBR that would fill a square, others each time.
export async function suggestBooks(userId: string, id: string, place: number): Promise<ListedBook[]> {
  const [challenge, tbr] = await Promise.all([challengeModel.findChallenge(userId, id), challengeModel.listTbrBooks(userId)]);
  const square = challenge?.squares.find((one) => one.place === place);
  if (!challenge || !square) throw new NotFoundError(GONE);
  const fitting = tbr.filter(({ book }) => fits(challenge.kind, square.asks, book));
  return pickSome(fitting, SUGGESTIONS, randomInt).map(({ id: bookId, authors, coverUrl, book }) => ({
    id: bookId,
    title: book.title,
    authors: authors.length ? authors : book.authors,
    coverUrl: coverUrl ?? book.coverUrl,
  }));
}

export async function changeLook(userId: string, id: string, look: ChallengeLook) {
  if (!(await challengeModel.updateLook(userId, id, look))) throw new NotFoundError(GONE);
}

export async function removeChallenge(userId: string, id: string) {
  if (!(await challengeModel.deleteChallenge(userId, id))) throw new NotFoundError(GONE);
}
