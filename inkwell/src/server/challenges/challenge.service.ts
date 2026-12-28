import "server-only";
import { randomInt } from "node:crypto";
import type { ChallengeKind, ChallengeLook } from "@/generated/prisma/enums";
import { listTopics } from "@/server/books/book.service";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { goalYear } from "@/server/goals/goal.rules";
import { firstTopic, shownGenre } from "@/server/library/book-topics.rules";
import { getJournalYears } from "@/server/stats/stats.service";
import type { ListedBook } from "@/types/books.type";
import type { Challenge, ChallengeBook, ChallengeBookRow, ChallengeCard, TropeGenre } from "@/types/challenges.type";
import * as challengeModel from "./challenge.model";
import { cardTropes, fillSquares, fits, newSquares, pickSome, SUGGESTIONS, tropeGenres } from "./challenge.rules";

const GONE = "That challenge isn't in your journal anymore. Reload the page.";

// With the genre and trope the reader sees: their own once edited.
function challengeBook({ book, ...own }: ChallengeBookRow): ChallengeBook {
  return {
    title: book.title,
    genre: shownGenre({ genre: own.genre?.name ?? null, genreEdited: own.genreEdited }, book.genres.map(({ genre, ...row }) => ({ ...row, ...genre }))),
    trope: own.tropeEdited ? (own.trope?.name ?? null) : firstTopic(book.tropes.map(({ trope, ...row }) => ({ ...row, ...trope }))),
  };
}

async function listReads(userId: string, year: number) {
  const { startDate, endDate } = goalYear(year);
  const reads = await challengeModel.listFinishedReads(userId, startDate, endDate);
  return reads.map(({ id, userBook }) => ({
    read: { id, bookId: userBook.id, title: userBook.book.title, coverUrl: userBook.coverUrl ?? userBook.book.coverUrl },
    book: challengeBook(userBook),
  }));
}

// A year's challenges, with the reads that fill their squares. A read can be in
// several challenges.
export async function getChallenges(userId: string, year: number): Promise<Challenge[]> {
  const [challenges, reads] = await Promise.all([challengeModel.listChallenges(userId, year), listReads(userId, year)]);
  return challenges.map(({ id, kind, look, genre, squares: stored }) => {
    const squares = fillSquares({ kind, genre }, stored, reads);
    return { id, kind, look, genre, squares, filled: squares.filter(({ read }) => read).length };
  });
}

// Only which ones a year has, in the order of their pages.
export async function getStartedCards(userId: string, year: number): Promise<ChallengeCard[]> {
  return (await challengeModel.listStarted(userId, year)).map(({ kind, genre }) => ({ kind, genre }));
}

async function readTropes(userId: string) {
  const [{ tropes }, tbr] = await Promise.all([listTopics(), challengeModel.listTbrBooks(userId)]);
  return { tropes, books: tbr.map(challengeBook) };
}

// The genres a trope card can be of, by how much of it the reader's TBR covers (11g3).
export async function getTropeGenres(userId: string): Promise<TropeGenre[]> {
  const { tropes, books } = await readTropes(userId);
  return tropeGenres(tropes, books);
}

// The tropes of a new card, by what's in the reader's TBR.
async function pickTropes(userId: string, genre: string) {
  const { tropes, books } = await readTropes(userId);
  if (!tropeGenres(tropes, books).some(({ name }) => name === genre)) throw new ValidationError("That genre doesn't have enough tropes for a card.");
  return cardTropes(genre, tropes, books, randomInt);
}

// It shows the covers at first. A year has one trope
// card per genre, and only those have a genre. Says its place
// among the year's challenges, from 1.
export async function startChallenge(userId: string, year: number, kind: ChallengeKind, genre = ""): Promise<number> {
  if (!(await getJournalYears(userId)).includes(year)) throw new NotFoundError("There's no journal for that year.");
  if ((kind === "TROPES") !== (genre !== "")) throw new ValidationError("Choose a genre for the trope challenge.");
  const squares = newSquares(genre ? await pickTropes(userId, genre) : undefined);
  const created = await transaction((tx) => challengeModel.createChallenge(userId, { year, kind, genre }, squares, tx));
  if (!created) throw new ValidationError("You already have this challenge this year.");
  return (await challengeModel.listStarted(userId, year)).findIndex(({ id }) => id === created.id) + 1;
}

// A few books of the reader's TBR that would fill a square, others each time.
export async function suggestBooks(userId: string, id: string, place: number): Promise<ListedBook[]> {
  const [challenge, tbr] = await Promise.all([challengeModel.findChallenge(userId, id), challengeModel.listTbrBooks(userId)]);
  const square = challenge?.squares.find((one) => one.place === place);
  if (!challenge || !square) throw new NotFoundError(GONE);
  const fitting = tbr.filter((one) => fits(challenge, square.asks, challengeBook(one)));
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
