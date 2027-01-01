import { currentYear } from "@/server/goals/goal.rules";
import { DomainError } from "@/server/errors";
import type { YearUse } from "@/types/journal.type";

export const COVER_MESSAGE_MAX = 80;

// On a cover whose reader hasn't written their own. The year is under it.
export const DEFAULT_COVER_MESSAGE = "My year in books";

export const isPastYear = (year: number, now = new Date()) => year < currentYear(now);

// The sections a year's notebook doesn't have: a past year only has those it used (asked
// by the user). This year and the next only miss the matrix, until it has books to compare
// (F15, asked by the user).
export const hiddenSections = (year: number, use: YearUse, now = new Date()): string[] =>
  Object.entries(use).flatMap(([slug, isUsed]) => (isUsed || (slug !== "matrix" && !isPastYear(year, now)) ? [] : [slug]));

// What a year needs for a matrix: the books of two months, to compare.
export const FEWEST_COMPARED = 2;

export class ClosedYearError extends DomainError {
  constructor(year: number) {
    super(`${year} is over, so its series and challenges can't be changed anymore.`, "INVALID");
  }
}

// Those a past year has are only to look at (asked by the user).
export function requireOpenYear(year: number, now = new Date()) {
  if (isPastYear(year, now)) throw new ClosedYearError(year);
}
