import "server-only";
import { currentYear, goalYear } from "@/server/goals/goal.rules";
import { NotFoundError } from "@/server/errors";
import { shownPercent } from "@/server/journal/progress.rules";
import { sortByEnd } from "@/server/library/read-order.rules";
import type { Epitaph, Grave } from "@/types/graveyard.type";
import * as epitaphModel from "./epitaph.model";
import * as graveModel from "./grave.model";
import { graveDates } from "./graveyard.rules";

// The books given up on in a year (11j). Those with no end date belong to no year, so
// they're in this year's.
export async function getGraves(userId: string, year: number, now = new Date()): Promise<Grave[]> {
  const { startDate, endDate } = goalYear(year);
  const reads = await graveModel.listGivenUpReads(userId, startDate, endDate, year === currentYear(now));
  return sortByEnd(reads).map(({ id, userBook, sessions, epitaph, ...dates }) => {
    const last = sessions.at(0);
    return {
      id,
      bookId: userBook.id,
      title: userBook.book.title,
      dates: graveDates(dates, year),
      percent: last ? shownPercent(last.percent) : null,
      epitaph: epitaph?.text ?? null,
    };
  });
}

// The years a book was given up on in.
export async function listGraveYears(userId: string): Promise<number[]> {
  const reads = await graveModel.listGivenUpDates(userId);
  return [...new Set(reads.flatMap(({ endedAt }) => (endedAt ? [endedAt.getUTCFullYear()] : [])))];
}

// Writes a grave's epitaph, or removes it, whatever its year (asked by the user).
export async function saveEpitaph(userId: string, { readId, text }: Epitaph) {
  if (!(await epitaphModel.hasGrave(userId, readId))) throw new NotFoundError("That book isn't in your graveyard anymore.");
  if (text === null) await epitaphModel.removeEpitaph(userId, readId);
  else await epitaphModel.saveEpitaph(readId, text);
}
