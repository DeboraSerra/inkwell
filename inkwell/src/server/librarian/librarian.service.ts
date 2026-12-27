import { randomInt } from "node:crypto";
import { catalogTopics, readerTopics, shownTopics } from "@/server/library/book-topics.rules";
import { ValidationError } from "@/server/errors";
import { getBookDetails } from "@/server/library/library.service";
import type { ListedBook } from "@/types/books.type";
import type { BookTraits, LibrarianAnswers, LibrarianPick, PickedBook, TbrBook } from "@/types/librarian.type";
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

// Any book of the reader's TBR. `picked` are the ones this visit already had.
export async function pickAnyBook(userId: string, picked: string[]): Promise<LibrarianPick> {
  const rows = await librarianModel.listTbrIds(userId);
  const pick = rules.pickAny(rows.map(({ id }) => id), picked, randomInt);
  if (!pick) return {};
  return { book: await getPickedBook(userId, pick.id), startedOver: pick.startedOver };
}

// The TBR book closest to the reader's answers (9g2).
export async function pickByAnswers(
  userId: string,
  answers: LibrarianAnswers,
  picked: string[],
): Promise<LibrarianPick> {
  const pick = rules.pickByAnswers(await listTbrBooks(userId), answers, picked, randomInt);
  if (!pick) return {};
  return { book: await getPickedBook(userId, pick.id), startedOver: pick.startedOver, missed: pick.missed };
}

export async function listDiceBooks(userId: string): Promise<ListedBook[]> {
  const rows = await librarianModel.listTbrCovers(userId);
  return rows.map(({ id, authors, coverUrl, book }) => ({
    id,
    title: book.title,
    authors: authors.length ? authors : book.authors,
    coverUrl: coverUrl ?? book.coverUrl,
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
