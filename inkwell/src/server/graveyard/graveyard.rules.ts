import { shortDate } from "@/server/library/read-label.rules";
import type { StoredReadDates } from "@/types/library.type";

// The DNF graveyard (Phase 11j). Pure functions with no I/O, shared with the page.

export const GRAVES_PER_PAGE = 6;

// What a stone has room for on a phone.
export const EPITAPH_MAX = 60;

// As it's kept and counted: on one line.
export const epitaphLine = (text: string) => text.replaceAll(/\s+/g, " ").trim();

// An empty graveyard still has a page, to say so.
export const graveyardPageCount = (graves: number) => Math.max(1, Math.ceil(graves / GRAVES_PER_PAGE));

// "3 Jan – 20 Jan", "? – June", or null when nothing is known.
export function graveDates({ startedAt, startedAtPrecision, endedAt, endedAtPrecision }: StoredReadDates, year: number) {
  if (!startedAt && !endedAt) return null;
  const started = shortDate(startedAt, startedAtPrecision, year);
  const ended = shortDate(endedAt, endedAtPrecision, year);
  return started === ended ? ended : `${started} – ${ended}`;
}
