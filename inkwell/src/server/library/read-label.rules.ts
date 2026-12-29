// The read dates a shelf card shows, at the precision that's known. Pure, so
// it's unit-tested without a browser, and shared with client components.
import { DatePrecision, ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import type { ShelfRead } from "@/types/books.type";
import type { PartialDate } from "@/types/dates.type";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2024", "Oct 24" or "5 Oct 25": never a day or month that isn't known. A
// year alone is shown in full, since two digits on their own read like a day.
// Read dates are calendar dates stored in UTC, so they're read in UTC too.
export function formatPartialDate({ date, precision }: PartialDate) {
  if (precision === DatePrecision.YEAR) return String(date.getUTCFullYear());
  const year = String(date.getUTCFullYear() % 100).padStart(2, "0");
  const month = `${MONTHS[date.getUTCMonth()]} ${year}`;
  return precision === DatePrecision.MONTH ? month : `${date.getUTCDate()} ${month}`;
}

// "3 Jan", with the year only when it isn't the `year`, or "?" when it isn't known
// (asked by the user).
export function shortDate(date: Date | null, precision: DatePrecision, year: number) {
  if (!date) return "?";
  const text = formatPartialDate({ date, precision });
  return precision === DatePrecision.YEAR || date.getUTCFullYear() !== year ? text : text.slice(0, -3);
}

function finishedLabel(started?: string, ended?: string) {
  if (started && ended) return `${started} – ${ended}`;
  if (ended) return `${ended}`;
  return started && `${started}`;
}

// What the card says about the latest read, or undefined when there's
// nothing to say: Wishlist and TBR show no dates, and a read with no dates
// (as after a bulk move) shows nothing rather than "Started —".
export function readDatesLabel(status: ReadingStatus, read: ShelfRead | null) {
  if (!read) return undefined;
  const started = read.started && formatPartialDate(read.started);
  const ended = read.ended && formatPartialDate(read.ended);

  if (status === ReadingStatus.READING) return started && `${started}`;
  if (status === ReadingStatus.FINISHED) return finishedLabel(started, ended);
  if (status === ReadingStatus.DNF) {
    const parts = [started && `Started ${started}`, ended && `Stopped ${ended}`].filter(Boolean);
    return parts.length ? parts.join(" · ") : undefined;
  }
  return undefined;
}

const LONG_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_MS = 86_400_000;

// "20 November 2026", "March 2024" or "2019": written out, for a book's page,
// never with a day or month that isn't known. `withYear: false` leaves the
// year off, for the start of a span ending the same year.
export function formatLongDate({ date, precision }: PartialDate, withYear = true) {
  const year = String(date.getUTCFullYear());
  if (precision === DatePrecision.YEAR) return year;
  const month = LONG_MONTHS[date.getUTCMonth()];
  const day = precision === DatePrecision.DAY ? `${date.getUTCDate()} ` : "";
  return withYear ? `${day}${month} ${year}` : `${day}${month}`;
}

const BADGES: Record<ReadOutcome, string> = {
  [ReadOutcome.FINISHED]: "Finished",
  [ReadOutcome.DNF]: "DNF",
};

// How many days a read took, counting the first and the last, when both are known.
export function daysToRead({ started, ended }: ShelfRead): number | null {
  if (started?.precision !== DatePrecision.DAY || ended?.precision !== DatePrecision.DAY) return null;
  return Math.max(Math.round((ended.date.getTime() - started.date.getTime()) / DAY_MS) + 1, 1);
}

// One read on a book's timeline: its badge, its dates ("5 October → 2
// November 2025", "Started March 2024", "2019") and, when both days are
// known, how long it took, counting the first and last days (13 → 16 December
// is 4 days). Dates and length are left out when unknown.
export function readTimelineEntry({ outcome, started, ended }: ShelfRead & { outcome: ReadOutcome | null }) {
  const badge = outcome ? BADGES[outcome] : "Reading";
  let dates: string | undefined;
  if (started && ended) {
    const sameYear = started.date.getUTCFullYear() === ended.date.getUTCFullYear();
    const bothYears = started.precision === DatePrecision.YEAR && ended.precision === DatePrecision.YEAR;
    dates = sameYear && bothYears
      ? formatLongDate(ended)
      : `${formatLongDate(started, !sameYear || started.precision === DatePrecision.YEAR)} → ${formatLongDate(ended)}`;
  } else if (started) {
    dates = `Started ${formatLongDate(started)}`;
  } else if (ended) {
    dates = outcome === ReadOutcome.DNF ? `Stopped ${formatLongDate(ended)}` : formatLongDate(ended);
  }
  const days = daysToRead({ started, ended });
  if (!days) return { badge, dates, duration: undefined };
  return { badge, dates, duration: days === 1 ? "1 day" : `${days} days` };
}
