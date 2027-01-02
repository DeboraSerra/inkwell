import "server-only";
import { randomInt } from "node:crypto";
import { BingoShape, type ChallengeKind, type ChallengeLook } from "@/generated/prisma/enums";
import { getReaderDay } from "@/server/auth/reader-day.service";
import { listTopics } from "@/server/books/book.service";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { currentYear, goalYear } from "@/server/goals/goal.rules";
import { requireOpenYear } from "@/server/notebook/notebook.rules";
import { countedFormats } from "@/server/reviews/formats-read.rules";
import { getJournalYears } from "@/server/stats/stats.service";
import type { ListedBook } from "@/types/books.type";
import type { BingoDeal, Challenge, ChallengeBook, ChallengeCard, CustomCard, DealtBingo, FittingSquare, OpenChallenge, SquareChoice, StoredSquare, TropeGenre } from "@/types/challenges.type";
import { bingoSquares, canStartBingo, dealPrompts, hasPromptsLeft, isBingoCard } from "./bingo.rules";
import { readBook, waitingBook } from "./challenge-book.rules";
import * as challengeModel from "./challenge.model";
import { AUTHORS_PER_CARD, cardTropes, chosenReads, countFillable, fillSquares, fits, GENRES_PER_CARD, genresOf, isDrawnCard, newAuthors, newSquares, tropeGenres } from "./challenge.rules";
import { hasLineLeft } from "./challenge-lines.rules";
import { canStartCustom } from "./custom.rules";
import { challengesToFill, fittingSquares, openChallenges } from "./open-challenges.rules";
import { pickSome } from "./pick.rules";

const SUGGESTIONS = 5;

const GONE = "That challenge isn't in your journal anymore. Reload the page.";

// The reader's TBR, as it is on their day.
async function listWaitingBooks(userId: string) {
  const [tbr, today] = await Promise.all([challengeModel.listTbrBooks(userId), getReaderDay(userId)]);
  return tbr.map((one) => waitingBook(one, today));
}

async function listReads(userId: string, year: number) {
  const { startDate, endDate } = goalYear(year);
  const reads = await challengeModel.listFinishedReads(userId, startDate, endDate);
  return reads.map(({ id, userBook, review, ...dates }) => ({
    read: { id, bookId: userBook.id, title: userBook.book.title, coverUrl: userBook.coverUrl ?? userBook.book.coverUrl, ...(dates.endedAt && { ended: { date: dates.endedAt, precision: dates.endedAtPrecision } }) },
    book: readBook({ ...userBook, formats: countedFormats(review, userBook.formats) }, { id, ...dates }),
    authors: userBook.authors.length ? userBook.authors : userBook.book.authors,
  }));
}

// A year's challenges, with the reads that fill their squares. A read can be in
// several challenges, but a book only on one of the bingos (asked by the user), the
// first started before the next.
export async function getChallenges(userId: string, year: number): Promise<Challenge[]> {
  const [challenges, reads] = await Promise.all([challengeModel.listChallenges(userId, year), listReads(userId, year)]);
  // Only a bingo's squares can share books, so only they need to know which are hard.
  const tbr = challenges.some(({ kind }) => kind === "BINGO") ? await listWaitingBooks(userId) : [];
  const bingos = challenges.filter(({ kind }) => kind === "BINGO");
  // Those the reader chose for a square stay there, whichever card fills first.
  const chosenOn = new Map(bingos.map(({ id, squares }) => [id, [...chosenReads(squares, reads).values()].map(({ bookId }) => bookId)]));
  const onBingos = new Set<string>();
  return challenges.map(({ id, kind, look, genre, name, format, shape, squares: stored }) => {
    const isBingo = kind === "BINGO";
    const elsewhere = new Set([...onBingos, ...bingos.flatMap((one) => (one.id === id ? [] : (chosenOn.get(one.id) ?? [])))]);
    const squares = isBingo
      ? fillSquares({ kind, genre }, stored, reads.filter(({ read }) => !elsewhere.has(read.bookId)), tbr)
      : fillSquares({ kind, genre }, stored, reads);
    if (isBingo) for (const { read } of squares) if (read) onBingos.add(read.bookId);
    return { id, kind, look, genre, name, format, shape, squares, filled: squares.filter(({ read }) => read).length };
  });
}

// Those with empty squares, of the kinds the reader shows on the dashboard (F36).
export async function getOpenChallenges(userId: string, year: number, kinds: readonly ChallengeKind[]): Promise<OpenChallenge[]> {
  return kinds.length > 0 ? openChallenges(await getChallenges(userId, year), kinds) : [];
}

// Whether this year has an empty square that a book can be found for (F37).
export async function hasSquaresToFill(userId: string): Promise<boolean> {
  return challengesToFill(await getChallenges(userId, currentYear(await getReaderDay(userId)))).length > 0;
}

// This year's empty squares that books of the reader's TBR fit, by library book.
export async function getFittingSquares(userId: string): Promise<Map<string, FittingSquare[]>> {
  const today = await getReaderDay(userId);
  const year = currentYear(today);
  const [challenges, tbr] = await Promise.all([getChallenges(userId, year), challengeModel.listTbrBooks(userId)]);
  return fittingSquares(challenges, year, tbr.map((one) => ({ id: one.id, book: waitingBook(one, today) })));
}

// Only which ones a year has, in the order of their pages.
export async function getStartedCards(userId: string, year: number): Promise<ChallengeCard[]> {
  return (await challengeModel.listStarted(userId, year)).map(({ kind, genre, name }) => ({ kind, genre, name }));
}

async function readTropes(userId: string) {
  const [{ tropes }, books] = await Promise.all([listTopics(), listWaitingBooks(userId)]);
  return { tropes, books };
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

const promptsOn = (cards: readonly { squares: readonly StoredSquare[] }[]) => cards.flatMap(({ squares }) => squares.map(({ asks }) => asks));

const SHAPES = Object.values(BingoShape);

// A new bingo card, another each time (11g4), with no prompt of the year's others.
// Nothing is kept until it's started.
export async function dealBingo(userId: string, year: number): Promise<DealtBingo> {
  requireOpenYear(year, await getReaderDay(userId));
  const [challenges, books] = await Promise.all([challengeModel.listChallenges(userId, year), listWaitingBooks(userId)]);
  const used = promptsOn(challenges.filter(({ kind }) => kind === "BINGO"));
  if (!hasPromptsLeft(used)) throw new ValidationError("There are no prompts left for another card this year.");
  const prompts = dealPrompts(books, randomInt, used);
  return { prompts, shape: SHAPES[randomInt(SHAPES.length)], fillable: countFillable({ kind: "BINGO", genre: "" }, bingoSquares(prompts), books) };
}

// The authors in the reader's TBR they haven't read, started or given up on.
async function listNewAuthors(userId: string) {
  const [tbr, known] = await Promise.all([challengeModel.listTbrBooks(userId), challengeModel.listKnownAuthors(userId)]);
  return newAuthors(tbr.flatMap(({ authors, book }) => (authors.length ? authors : book.authors)), known);
}

// The authors of a new card, others each time (F21). Nothing is kept until it's started.
export async function dealAuthors(userId: string, year: number): Promise<string[]> {
  requireOpenYear(year, await getReaderDay(userId));
  const authors = await listNewAuthors(userId);
  if (authors.length < AUTHORS_PER_CARD) throw new ValidationError(`Your TBR needs at least ${AUTHORS_PER_CARD} authors you haven't read yet.`);
  return pickSome(authors, AUTHORS_PER_CARD, randomInt);
}

async function authorCard(userId: string, names: string[]) {
  if (!isDrawnCard(names, AUTHORS_PER_CARD, await listNewAuthors(userId))) throw new ValidationError("Some of those authors aren't new to you anymore. Shuffle the card and try again.");
  return { squares: newSquares(names), number: 1, shape: null };
}

const listTbrGenres = async (userId: string) => genresOf(await listWaitingBooks(userId));

// The genres of a new card, only those a book of the reader's TBR has (F22).
export async function dealGenres(userId: string, year: number): Promise<string[]> {
  requireOpenYear(year, await getReaderDay(userId));
  const genres = await listTbrGenres(userId);
  if (genres.length < GENRES_PER_CARD) throw new ValidationError(`Your TBR needs books of at least ${GENRES_PER_CARD} genres.`);
  return pickSome(genres, GENRES_PER_CARD, randomInt);
}

async function genreCard(userId: string, names: string[]) {
  if (!isDrawnCard(names, GENRES_PER_CARD, await listTbrGenres(userId))) throw new ValidationError("Some of those genres aren't in your TBR anymore. Shuffle the card and try again.");
  return { squares: newSquares(names), number: 1, shape: null };
}

// Another only starts once the year's others are full, as asked by the user.
async function bingoCard(userId: string, year: number, { prompts, shape }: BingoDeal) {
  const [bingos, stored] = await Promise.all([getChallenges(userId, year), challengeModel.listChallenges(userId, year)]);
  const used = new Set(promptsOn(bingos.filter(({ kind }) => kind === "BINGO")));
  if (!canStartBingo(bingos)) throw new ValidationError("Fill the bingo card you have before starting another.");
  if (!isBingoCard(prompts) || prompts.some((one) => used.has(one))) throw new ValidationError("That card isn't a whole one. Shuffle it and try again.");
  const number = Math.max(0, ...stored.filter(({ kind }) => kind === "BINGO").map((one) => one.number)) + 1;
  return { squares: bingoSquares(prompts), number, shape };
}

async function newCard(userId: string, year: number, kind: ChallengeKind, genre: string, bingo?: BingoDeal, names: string[] = []) {
  if ((kind === "TROPES") !== (genre !== "")) throw new ValidationError("Choose a genre for the trope challenge.");
  if (kind === "BINGO") return bingoCard(userId, year, bingo ?? { prompts: [], shape: BingoShape.HEART });
  if (kind === "AUTHORS") return authorCard(userId, names);
  if (kind === "GENRES") return genreCard(userId, names);
  if (kind === "CUSTOM") throw new ValidationError("Write the challenge's prompts first.");
  return { squares: newSquares(genre ? await pickTropes(userId, genre) : undefined), number: 1, shape: null };
}

async function requireJournal(userId: string, year: number) {
  const today = await getReaderDay(userId);
  if (!(await getJournalYears(userId, today)).includes(year)) throw new NotFoundError("There's no journal for that year.");
  requireOpenYear(year, today);
}

// Its place among the year's challenges, from 1.
async function addChallenge(userId: string, challenge: Parameters<typeof challengeModel.createChallenge>[1], squares: StoredSquare[]) {
  if (!hasLineLeft(await challengeModel.listStarted(userId, challenge.year), challenge.kind)) throw new ValidationError("The challenges page has no room left for another this year.");
  const created = await transaction((tx) => challengeModel.createChallenge(userId, challenge, squares, tx));
  if (!created) throw new ValidationError("You already have this challenge this year.");
  return (await challengeModel.listStarted(userId, challenge.year)).findIndex(({ id }) => id === created.id) + 1;
}

// It shows the covers at first. A year has one trope card per genre, and only those
// have a genre; only the bingo, the authors and the genres have a card, which the reader saw before starting.
// Says its place among the year's challenges, from 1.
export async function startChallenge(userId: string, year: number, kind: ChallengeKind, genre = "", bingo?: BingoDeal, names?: string[]): Promise<number> {
  await requireJournal(userId, year);
  const { squares, number, shape } = await newCard(userId, year, kind, genre, bingo, names);
  return addChallenge(userId, { year, kind, genre, number, shape }, squares);
}

// One the reader wrote (F26), once the year's others are full.
export async function startCustom(userId: string, year: number, { name, format, prompts }: CustomCard): Promise<number> {
  await requireJournal(userId, year);
  const [challenges, stored] = await Promise.all([getChallenges(userId, year), challengeModel.listChallenges(userId, year)]);
  if (!canStartCustom(challenges)) throw new ValidationError("Fill the custom challenge you have before starting another.");
  const customs = stored.filter(({ kind }) => kind === "CUSTOM");
  const isBingo = format === "BINGO";
  const number = Math.max(0, ...customs.map((one) => one.number)) + 1;
  return addChallenge(userId, { year, kind: "CUSTOM", genre: "", name, format, number, shape: isBingo ? SHAPES[randomInt(SHAPES.length)] : null }, isBingo ? bingoSquares(prompts) : newSquares(prompts));
}

// A few books of the reader's TBR that would fill a square, others each time. Those owned
// as physical come first (F38).
export async function suggestBooks(userId: string, id: string, place: number): Promise<ListedBook[]> {
  const [challenge, tbr, today] = await Promise.all([challengeModel.findChallenge(userId, id), challengeModel.listTbrBooks(userId), getReaderDay(userId)]);
  const square = challenge?.squares.find((one) => one.place === place);
  if (!challenge || !square) throw new NotFoundError(GONE);
  const fitting = tbr.filter((one) => fits(challenge, square.asks, waitingBook(one, today)));
  const isPhysical = ({ formats }: (typeof fitting)[number]) => formats.includes("PHYSICAL");
  const physical = pickSome(fitting.filter(isPhysical), SUGGESTIONS, randomInt);
  const others = pickSome(fitting.filter((one) => !isPhysical(one)), SUGGESTIONS - physical.length, randomInt);
  return [...physical, ...others].map(({ id: bookId, authors, coverUrl, book }) => ({
    id: bookId,
    title: book.title,
    authors: authors.length ? authors : book.authors,
    coverUrl: coverUrl ?? book.coverUrl,
  }));
}

// A square whose book can still be changed, or added when it's empty, and the year's
// finished reads that could go in it: on a bingo, any whose book isn't on one of the year's
// bingos, and on a custom challenge, any whose book isn't on it.
async function findChange(userId: string, id: string, place: number) {
  const challenge = await challengeModel.findChallenge(userId, id);
  const stored = challenge?.squares.find((one) => one.place === place);
  if (!challenge || !stored) throw new NotFoundError(GONE);
  requireOpenYear(challenge.year, await getReaderDay(userId));
  const isCustom = challenge.kind === "CUSTOM";
  if (challenge.kind !== "BINGO" && !isCustom) throw new ValidationError("That challenge fills by itself, so its books can't be changed.");
  const [challenges, reads] = await Promise.all([getChallenges(userId, challenge.year), listReads(userId, challenge.year)]);
  const sharing = challenges.filter((one) => (isCustom ? one.id === id : one.kind === "BINGO"));
  const square = sharing.find((one) => one.id === id)?.squares.find((one) => one.place === place);
  if (square?.isChanged && !isCustom) throw new ValidationError("You already changed that square's book.");
  if (!square) throw new NotFoundError(GONE);
  const used = new Set(sharing.flatMap(({ squares }) => squares.map(({ read }) => read?.bookId)));
  const choices = reads.filter(({ read }, index) => !used.has(read.bookId) && reads.findIndex((one) => one.read.bookId === read.bookId) === index);
  return { isCustom, stored, current: square.read, reads, choices, isFitting: (book: ChallengeBook) => fits(challenge, stored.asks, book) };
}

// Those that seem to fit first, each by its read.
export async function listSquareChoices(userId: string, id: string, place: number): Promise<SquareChoice[]> {
  const { choices, isFitting } = await findChange(userId, id, place);
  return choices
    .map(({ read, book, authors }) => ({ id: read.id, title: read.title, authors, coverUrl: read.coverUrl, isFitting: isFitting(book) }))
    .toSorted((a, b) => Number(b.isFitting) - Number(a.isFitting) || a.title.localeCompare(b.title));
}

// Once for each square of a bingo, as asked by the user, where one without a read is empty
// until a new one fits. On a custom challenge, as often as the reader likes.
export async function changeSquareBook(userId: string, id: string, place: number, readId: string | null) {
  const { isCustom, stored, current, reads, choices } = await findChange(userId, id, place);
  if (!readId && !current) throw new ValidationError("That square has no book to take out.");
  if (readId && !choices.some(({ read }) => read.id === readId)) throw new ValidationError("That book can't be chosen. Open the square again.");
  const passedOver = isCustom ? [] : [...new Set([...(current ? [current.id] : []), ...(readId ? [] : reads.map(({ read }) => read.id))])];
  const isSaved = await challengeModel.changeSquare(userId, id, place, stored.readId, { readId, keptEmpty: !readId && !isCustom, passedOver });
  if (!isSaved) throw new ValidationError(isCustom ? "That book changed in the meantime. Reload the page." : "You already changed that square's book.");
}

export async function changeLook(userId: string, id: string, look: ChallengeLook) {
  if (!(await challengeModel.updateLook(userId, id, look))) throw new NotFoundError(GONE);
}

export async function removeChallenge(userId: string, id: string) {
  const found = await challengeModel.findChallenge(userId, id);
  if (found) requireOpenYear(found.year, await getReaderDay(userId));
  if (!(await challengeModel.deleteChallenge(userId, id))) throw new NotFoundError(GONE);
}
