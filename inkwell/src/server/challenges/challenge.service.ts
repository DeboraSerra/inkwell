import "server-only";
import type { ChallengeKind } from "@/generated/prisma/enums";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { goalYear } from "@/server/goals/goal.rules";
import { getJournalYears } from "@/server/stats/stats.service";
import type { Challenge, ChallengeRead } from "@/types/challenges.type";
import type { Tx } from "@/types/server.type";
import * as challengeModel from "./challenge.model";
import { fillSquares, fits, newSquares } from "./challenge.rules";

const GONE = "That challenge isn't in your journal anymore. Reload the page.";

async function listReads(userId: string, year: number, tx?: Tx): Promise<ChallengeRead[]> {
  const { startDate, endDate } = goalYear(year);
  const reads = await challengeModel.listFinishedReads(userId, startDate, endDate, tx);
  return reads.map(({ id, userBook }) => ({ id, title: userBook.book.title }));
}

// A year's challenges, with the reads that fill their squares. A read can be in
// several challenges.
export async function getChallenges(userId: string, year: number): Promise<Challenge[]> {
  const [challenges, reads] = await Promise.all([challengeModel.listChallenges(userId, year), listReads(userId, year)]);
  return challenges.map(({ id, kind, squares: stored }) => {
    const squares = fillSquares(kind, stored, reads);
    return { id, kind, squares, filled: squares.filter(({ read }) => read).length };
  });
}

export async function startChallenge(userId: string, year: number, kind: ChallengeKind) {
  if (!(await getJournalYears(userId)).includes(year)) throw new NotFoundError("There's no journal for that year.");
  const created = await transaction((tx) => challengeModel.createChallenge(userId, { year, kind }, newSquares(kind), tx));
  if (!created) throw new ValidationError("You already have this challenge this year.");
}

// Puts a read in a square, or keeps the square empty with null.
export async function chooseRead(userId: string, id: string, place: number, readId: string | null) {
  await transaction(async (tx) => {
    await challengeModel.lockChallenge(userId, id, tx);
    const challenge = await challengeModel.findChallenge(userId, id, tx);
    const square = challenge?.squares.find((one) => one.place === place);
    if (!challenge || !square) throw new NotFoundError(GONE);
    if (readId !== null) {
      const read = (await listReads(userId, challenge.year, tx)).find((one) => one.id === readId);
      if (!read) throw new ValidationError(`That book isn't one you finished in ${challenge.year}.`);
      if (!fits(challenge.kind, square.asks, read)) throw new ValidationError(`${read.title} doesn't fit ${square.asks}.`);
      if (challenge.squares.some((one) => one.place !== place && one.readId === readId)) {
        throw new ValidationError(`${read.title} is already in another square of this challenge.`);
      }
    }
    await challengeModel.updateSquare(userId, id, place, { readId, keptEmpty: readId === null }, tx);
  });
}
