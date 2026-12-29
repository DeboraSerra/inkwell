import "server-only";
import { ValidationError } from "@/server/errors";
import { getFinishedByMonth } from "@/server/stats/stats.service";
import type { MonthFavorite, MonthPick } from "@/types/favorites.type";
import { monthFavorites, withoutRereads } from "./favorites.rules";
import * as monthPickModel from "./month-pick.model";

async function listFirstReads(userId: string, year: number) {
  const months = await getFinishedByMonth(userId, year);
  const bookIds = months.flatMap(({ books }) => books.map(({ id }) => id));
  return withoutRereads(months, await monthPickModel.listFinishedReadsOf(userId, bookIds));
}

// Reads with only a year known have no month, so they're never offered.
export async function getMonthFavorites(userId: string, year: number): Promise<MonthFavorite[]> {
  const [months, picks] = await Promise.all([listFirstReads(userId, year), monthPickModel.listMonthPicks(userId, year)]);
  return monthFavorites(months, picks);
}

// Any time, and as often as the reader likes.
export async function pickMonthBook(userId: string, year: number, { month, readId }: MonthPick) {
  const months = await listFirstReads(userId, year);
  if (!months[month - 1]?.books.some((book) => book.readId === readId)) throw new ValidationError("That book can't be picked for that month. Reload the page.");
  await monthPickModel.saveMonthPick(userId, year, { month, readId });
}
