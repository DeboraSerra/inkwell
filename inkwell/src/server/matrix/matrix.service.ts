import "server-only";
import { ValidationError } from "@/server/errors";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import { catalogTopics, readerTopics, shownTopics } from "@/server/library/book-topics.rules";
import type { MonthFavorite } from "@/types/favorites.type";
import type { Matrix, YearFavorite } from "@/types/matrix.type";
import * as matrixChoiceModel from "./matrix-choice.model";
import { hasWinner, matrixChoices, matrixPlaces, toStoredChoice } from "./matrix.rules";

// `favorites` are the year's, from getMonthFavorites.
export async function getMatrix(userId: string, favorites: readonly MonthFavorite[]): Promise<Matrix> {
  const books = favorites.flatMap(({ month, pick }) => (pick ? [{ month, book: pick }] : []));
  const stored = await matrixChoiceModel.listMatrixChoices(userId, books.map(({ book }) => book.readId));
  const choices = matrixChoices(books, stored);
  const available = favorites.filter((month) => month.books.length > 0).map(({ month }) => month);
  return { available, books, choices, places: matrixPlaces(books.map(({ month }) => month), choices) };
}

// Which of two books of the year's months was liked more, chosen or changed.
export async function chooseBook(userId: string, year: number, likedReadId: string, otherReadId: string) {
  const picked = (await getMonthFavorites(userId, year)).map(({ pick }) => pick?.readId);
  if (likedReadId === otherReadId || !picked.includes(likedReadId) || !picked.includes(otherReadId)) {
    throw new ValidationError("Those aren't books of the month anymore. Reload the page.");
  }
  await matrixChoiceModel.saveMatrixChoice(userId, toStoredChoice(likedReadId, otherReadId));
}

// The favorite of each of these years that has one: the winner of its matrix, once there is
// one, by the same rule as its fireworks.
export async function getYearFavorites(userId: string, years: readonly number[], now = new Date()): Promise<YearFavorite[]> {
  const today = now.toISOString().slice(0, 10);
  const winners = await Promise.all(
    years.map(async (year) => {
      const matrix = await getMatrix(userId, await getMonthFavorites(userId, year));
      if (!hasWinner(matrix, year, today)) return [];
      return matrix.books.filter(({ month }) => month === matrix.places[0].month).map(({ book }) => ({ year, readId: book.readId }));
    }),
  );
  const found = winners.flat();
  if (found.length === 0) return [];
  const rows = await matrixChoiceModel.listBooksOfReads(userId, found.map(({ readId }) => readId));
  return found.flatMap(({ year, readId }) => {
    const userBook = rows.find(({ id }) => id === readId)?.userBook;
    if (!userBook) return [];
    const { id, coverUrl, authors, book } = userBook;
    const { genre, trope } = shownTopics(readerTopics(userBook), catalogTopics(book));
    return [{ year, id, title: book.title, authors: authors.length > 0 ? authors : book.authors, coverUrl: coverUrl ?? book.coverUrl, genre, trope }];
  });
}
