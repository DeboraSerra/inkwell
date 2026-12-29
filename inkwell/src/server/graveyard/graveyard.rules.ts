import { DatePrecision } from "@/generated/prisma/enums";
import { formatPartialDate } from "@/server/library/read-label.rules";
import type { GraveDates } from "@/types/graveyard.type";

// The DNF graveyard (Phase 11j). Pure functions with no I/O, shared with the page.

export const GRAVES_PER_PAGE = 6;

// What a stone has room for on a phone.
export const EPITAPH_MAX = 60;

// As it's kept and counted: on one line.
export const epitaphLine = (text: string) => text.replaceAll(/\s+/g, " ").trim();

// An empty graveyard still has a page, to say so.
export const graveyardPageCount = (graves: number) => Math.max(1, Math.ceil(graves / GRAVES_PER_PAGE));

// The last day a date can be, so one with only a month goes at that month's end.
function lastDay(date: Date | null, precision: DatePrecision) {
  if (!date) return Number.POSITIVE_INFINITY;
  if (precision === DatePrecision.DAY) return date.getTime();
  const [year, month] = [date.getUTCFullYear(), date.getUTCMonth()];
  return precision === DatePrecision.MONTH ? Date.UTC(year, month + 1, 0) : Date.UTC(year, 12, 0);
}

// How much of its date is known, for those given up on the same day.
const PRECISIONS: DatePrecision[] = [DatePrecision.DAY, DatePrecision.MONTH, DatePrecision.YEAR];

// By the day given up, and those with no date last.
export const sortGraves = <T extends GraveDates>(reads: readonly T[]): T[] =>
  [...reads].sort((a, b) => {
    const [first, second] = [lastDay(a.endedAt, a.endedAtPrecision), lastDay(b.endedAt, b.endedAtPrecision)];
    if (first !== second) return first < second ? -1 : 1;
    return PRECISIONS.indexOf(a.endedAtPrecision) - PRECISIONS.indexOf(b.endedAtPrecision);
  });

// "3 Jan", with the year only when it isn't the notebook's, or "?" when it isn't known
// (asked by the user).
function dateText(date: Date | null, precision: DatePrecision, year: number) {
  if (!date) return "?";
  const text = formatPartialDate({ date, precision });
  return precision === DatePrecision.YEAR || date.getUTCFullYear() !== year ? text : text.slice(0, -3);
}

// "3 Jan – 20 Jan", "? – June", or null when nothing is known.
export function graveDates({ startedAt, startedAtPrecision, endedAt, endedAtPrecision }: GraveDates, year: number) {
  if (!startedAt && !endedAt) return null;
  const started = dateText(startedAt, startedAtPrecision, year);
  const ended = dateText(endedAt, endedAtPrecision, year);
  return started === ended ? ended : `${started} – ${ended}`;
}
