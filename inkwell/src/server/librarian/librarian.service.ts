import { randomInt } from "node:crypto";
import { catalogTopics, readerTopics, shownTopics } from "@/server/library/book-topics.rules";
import { getFittingSquares } from "@/server/challenges/challenge.service";
import { ValidationError } from "@/server/errors";
import { isSectionShown } from "@/server/notebook/notebook.service";
import { getBookDetails } from "@/server/library/library.service";
import type { FittingSquare } from "@/types/challenges.type";
import type { BookTraits, DiceBook, LibrarianAnswers, LibrarianPick, PickedBook, TbrBook } from "@/types/librarian.type";
import * as librarianModel from "./librarian.model";
import * as rules from "./librarian.rules";

async function listTbrBooks(userId: string): Promise<TbrBook[]> {
  const rows = await librarianModel.listTbrBooks(userId);
  return rows.map((row) => ({
    id: row.id,
    formats: row.formats,
    title: row.book.title,
    authors: row.authors.length ? row.authors : row.book.authors,
    lengthCategory: row.book.lengthCategory,
    ...shownTopics(readerTopics(row), catalogTopics(row.book)),
  }));
}

async function getPickedBook(userId: string, userBookId: string): Promise<PickedBook> {
  const { id, title, authors, coverUrl, formats, genre, trope, pageCount, audioMinutes, lengthCategory } =
    await getBookDetails(userId, userBookId);
  return { id, title, authors, coverUrl, formats, genre, trope, pageCount, audioMinutes, lengthCategory };
}

// What the questions can match, one entry per TBR book.
export async function getTbrTraits(userId: string): Promise<BookTraits[]> {
  return rules.traitsOf(await listTbrBooks(userId));
}

// The squares of the reader's challenges that books of the TBR fit, which are picked first (F37).
async function favoredBooks(userId: string, forChallenges: boolean): Promise<Map<string, FittingSquare[]>> {
  if (!forChallenges) return new Map();
  const [fitting, isLinked] = await Promise.all([getFittingSquares(userId), isSectionShown(userId, "challenges")]);
  if (isLinked) return fitting;
  return new Map([...fitting].map(([id, squares]) => [id, squares.map((square) => ({ ...square, isUnlinked: true }))]));
}

// Any book of the reader's TBR. `picked` are the ones this visit already had.
export async function pickAnyBook(userId: string, picked: string[], forChallenges: boolean): Promise<LibrarianPick> {
  const [rows, favored] = await Promise.all([librarianModel.listTbrIds(userId), favoredBooks(userId, forChallenges)]);
  const pick = rules.pickAny(rows.map(({ id }) => id), picked, randomInt, new Set(favored.keys()));
  if (!pick) return {};
  return { book: await getPickedBook(userId, pick.id), startedOver: pick.startedOver, fits: favored.get(pick.id) };
}

// The TBR book closest to the reader's answers (9g2).
export async function pickByAnswers(
  userId: string,
  answers: LibrarianAnswers,
  picked: string[],
  forChallenges: boolean,
): Promise<LibrarianPick> {
  const [books, favored] = await Promise.all([listTbrBooks(userId), favoredBooks(userId, forChallenges)]);
  const pick = rules.pickByAnswers(books, answers, picked, randomInt, new Set(favored.keys()));
  if (!pick) return {};
  return { book: await getPickedBook(userId, pick.id), startedOver: pick.startedOver, missed: pick.missed, fits: favored.get(pick.id) };
}

export async function listDiceBooks(userId: string): Promise<DiceBook[]> {
  const [rows, fitting] = await Promise.all([librarianModel.listTbrCovers(userId), getFittingSquares(userId)]);
  return rows.map(({ id, authors, coverUrl, book }) => ({
    id,
    title: book.title,
    authors: authors.length ? authors : book.authors,
    coverUrl: coverUrl ?? book.coverUrl,
    fits: fitting.get(id) ?? [],
  }));
}

// Rolls the die that fits these TBR books, which take its first numbers in this order (9g3).
export async function rollDice(userId: string, bookIds: string[]): Promise<LibrarianPick> {
  const tbr = new Set((await librarianModel.listTbrIds(userId)).map(({ id }) => id));
  if (!bookIds.every((id) => tbr.has(id))) {
    throw new ValidationError("Some of those books aren't on your TBR any more. Choose the books again.");
  }
  const rolls = rules.rollDie(rules.dieFor(bookIds.length), bookIds.length, randomInt);
  return { book: await getPickedBook(userId, bookIds[rolls[rolls.length - 1] - 1]), rolls };
}
