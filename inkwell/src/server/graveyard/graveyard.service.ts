import "server-only";
import { currentYear, goalYear } from "@/server/goals/goal.rules";
import { shownPercent } from "@/server/journal/progress.rules";
import type { Grave } from "@/types/graveyard.type";
import * as graveModel from "./grave.model";
import { graveDates, sortGraves } from "./graveyard.rules";

// The books given up on in a year (11j). Those with no end date belong to no year, so
// they're in this year's.
export async function getGraves(userId: string, year: number, now = new Date()): Promise<Grave[]> {
  const { startDate, endDate } = goalYear(year);
  const reads = await graveModel.listGivenUpReads(userId, startDate, endDate, year === currentYear(now));
  return sortGraves(reads).map(({ id, userBook, sessions, ...dates }) => {
    const last = sessions.at(0);
    return {
      id,
      bookId: userBook.id,
      title: userBook.book.title,
      dates: graveDates(dates, year),
      percent: last ? shownPercent(last.percent) : null,
    };
  });
}

// The years a book was given up on in.
export async function listGraveYears(userId: string): Promise<number[]> {
  const reads = await graveModel.listGivenUpDates(userId);
  return [...new Set(reads.flatMap(({ endedAt }) => (endedAt ? [endedAt.getUTCFullYear()] : [])))];
}
