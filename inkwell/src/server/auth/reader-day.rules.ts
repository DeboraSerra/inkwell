import { isTimeZone } from "./profile.rules";

// Which calendar day it is for a reader (F35). Every day is held as UTC midnight, so what
// counts days, months and years reads it with the UTC getters.

// The day moments are in somewhere. In UTC when the timezone isn't known, or this server
// doesn't know it.
export function daysIn(timeZone: string | null | undefined) {
  const format = new Intl.DateTimeFormat("en", {
    timeZone: timeZone && isTimeZone(timeZone) ? timeZone : "UTC",
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  return (moment: Date): Date => {
    const parts = format.formatToParts(moment);
    const part = (type: "year" | "month" | "day") => Number(parts.find((found) => found.type === type)?.value);
    return new Date(Date.UTC(part("year"), part("month") - 1, part("day")));
  };
}

export const dayIn = (timeZone: string | null | undefined, now = new Date()): Date => daysIn(timeZone)(now);

// Today, for a reader.
export const readerDay = (user: { timeZone: string | null } | null | undefined, now = new Date()): Date =>
  dayIn(user?.timeZone, now);
