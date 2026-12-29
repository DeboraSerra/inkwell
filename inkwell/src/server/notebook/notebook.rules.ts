import { currentYear } from "@/server/goals/goal.rules";
import { DomainError } from "@/server/errors";
import type { YearUse } from "@/types/journal.type";

export const COVER_MESSAGE_MAX = 80;

// On a cover whose reader hasn't written their own. The year is under it.
export const DEFAULT_COVER_MESSAGE = "My year in books";

export const isPastYear = (year: number, now = new Date()) => year < currentYear(now);

// The sections a year's notebook doesn't have. Challenges and series are only started in
// this year or the next, so a past year has them only if it did (asked by the user).
export function hiddenSections(year: number, use: YearUse, now = new Date()): string[] {
  if (!isPastYear(year, now)) return [];
  return [...(use.series ? [] : ["series"]), ...(use.challenges ? [] : ["challenges"])];
}

export class ClosedYearError extends DomainError {
  constructor(year: number) {
    super(`${year} is over, so its series and challenges can't be changed anymore.`, "INVALID");
  }
}

// Those a past year has are only to look at (asked by the user).
export function requireOpenYear(year: number, now = new Date()) {
  if (isPastYear(year, now)) throw new ClosedYearError(year);
}
