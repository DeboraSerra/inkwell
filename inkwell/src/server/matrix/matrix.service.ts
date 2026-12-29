import "server-only";
import { ValidationError } from "@/server/errors";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import type { MonthFavorite } from "@/types/favorites.type";
import type { Matrix } from "@/types/matrix.type";
import * as matrixChoiceModel from "./matrix-choice.model";
import { matrixChoices, matrixPlaces, toStoredChoice } from "./matrix.rules";

// `favorites` are the year's, from getMonthFavorites.
export async function getMatrix(userId: string, favorites: readonly MonthFavorite[]): Promise<Matrix> {
  const books = favorites.flatMap(({ month, pick }) => (pick ? [{ month, book: pick }] : []));
  const stored = await matrixChoiceModel.listMatrixChoices(userId, books.map(({ book }) => book.readId));
  const choices = matrixChoices(books, stored);
  return { books, choices, places: matrixPlaces(books.map(({ month }) => month), choices) };
}

// Which of two books of the year's months was liked more, chosen or changed.
export async function chooseBook(userId: string, year: number, likedReadId: string, otherReadId: string) {
  const picked = (await getMonthFavorites(userId, year)).map(({ pick }) => pick?.readId);
  if (likedReadId === otherReadId || !picked.includes(likedReadId) || !picked.includes(otherReadId)) {
    throw new ValidationError("Those aren't books of the month anymore. Reload the page.");
  }
  await matrixChoiceModel.saveMatrixChoice(userId, toStoredChoice(likedReadId, otherReadId));
}
