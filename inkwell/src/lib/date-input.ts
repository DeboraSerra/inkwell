import type { DatePart, DateParts } from "@/types/dates.type";
// The decisions behind PartialDateField's Day / Month / Year inputs, kept pure
// so they can be unit-tested without a browser. Validation of the date itself
// stays in partial-date.rules.ts.

export const DATE_PARTS: readonly DatePart[] = ["day", "month", "year"];
export const PART_LENGTH: Record<DatePart, number> = { day: 2, month: 2, year: 4 };

// Typing one of these in Day or Month moves on, so "5/10/2021" types naturally.
const SEPARATORS = new Set(["/", "-", ".", " "]);
// A pasted date is never longer than this; anything longer is pasted as typed.
const MAX_PASTE_LENGTH = 20;

export const isSeparator = (key: string) => SEPARATORS.has(key);
// Between hours and minutes, as in "1:05".
export const isTimeSeparator = (key: string) => key === ":" || isSeparator(key);

// Only digits, at most as many as the part takes.
export const cleanPart = (part: DatePart, text: string) =>
  text.replaceAll(/\D/g, "").slice(0, PART_LENGTH[part]);

// Whether this text fills the part. A single digit can too, when no two-digit
// value starts with it: no day starts with 4 to 9, and no month with 2 to 9.
// The year never moves on.
export function isPartComplete(part: DatePart, text: string) {
  if (part === "year") return false;
  if (text.length >= PART_LENGTH[part]) return true;
  if (text.length !== 1) return false;
  const digit = Number(text);
  return part === "day" ? digit >= 4 : digit >= 2;
}

export const nextPart = (part: DatePart): DatePart | undefined => DATE_PARTS[DATE_PARTS.indexOf(part) + 1];
export const previousPart = (part: DatePart): DatePart | undefined =>
  DATE_PARTS[DATE_PARTS.indexOf(part) - 1];

// How many digits each part takes in a pasted date.
const PASTED_DIGITS: Record<DatePart, { min: number; max: number }> = {
  day: { min: 1, max: 2 },
  month: { min: 1, max: 2 },
  year: { min: 4, max: 4 },
};

// The orders a pasted date can come in. The digit counts tell them apart, so
// "2021-10-05" is year first and "05/10/2021" is day first.
const PASTED_SHAPES: readonly DatePart[][] = [
  ["year"],
  ["month", "year"],
  ["year", "month"],
  ["day", "month", "year"],
  ["year", "month", "day"],
];

const fitsPart = (group: string, part: DatePart) => {
  const { min, max } = PASTED_DIGITS[part];
  return group.length >= min && group.length <= max && /^\d+$/.test(group);
};

// Splits a pasted date into its parts: "05/10/2021", "5-10-2021", "2021-10-05",
// "10/2021" or "2021". Returns undefined for anything else, which is then
// pasted as typed.
export function splitPastedDate(text: string): DateParts | undefined {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_PASTE_LENGTH) return undefined;
  // Split on single characters, so there's no pattern that could backtrack.
  const groups = [...trimmed]
    .map((char) => (isSeparator(char) ? "|" : char))
    .join("")
    .split("|")
    .filter(Boolean);

  const shape = PASTED_SHAPES.find(
    (parts) => parts.length === groups.length && parts.every((part, index) => fitsPart(groups[index], part)),
  );
  return shape && Object.fromEntries(shape.map((part, index) => [part, groups[index]]));
}

// The calendar's pick as the three parts, padded as they're typed (8.2g).
export const partsOfDate = (date: Date): Required<DateParts> => ({
  day: String(date.getDate()).padStart(2, "0"),
  month: String(date.getMonth() + 1).padStart(2, "0"),
  year: String(date.getFullYear()),
});

// The full date the three parts name, for the calendar to open on; undefined
// when any part is missing or the date doesn't exist (31/02).
export function dateOfParts({ day, month, year }: DateParts): Date | undefined {
  if (!day || !month || year?.length !== 4) return undefined;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const exists =
    date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day);
  return exists ? date : undefined;
}

// A date field's values for the reader's calendar day, as the form names them
// (`acquiredDay`…), for fields that start at today (8.2h).
export const todayValues = (name: string, now = new Date()): Record<string, string> => {
  const { day, month, year } = partsOfDate(now);
  return { [`${name}Day`]: day, [`${name}Month`]: month, [`${name}Year`]: year };
};

// A calendar day as text ("2026-11-28"), in the reader's timezone.
export const localDay = (date: Date) => {
  const { day, month, year } = partsOfDate(date);
  return `${year}-${month}-${day}`;
};

// The reader's own day, sent with a move to DNF (the day it was given up) and
// with reading progress.
export const localToday = () => localDay(new Date());
