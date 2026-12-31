import type { RecordNote, YearRecords } from "@/types/stats.type";
import { MONTHS } from "./month-names";

const count = (amount: number, unit: string) =>
  `${amount.toLocaleString("en-US")} ${unit}${amount === 1 ? "" : "s"}`;

const DAY_OF_YEAR = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

// A wait can be of years, so it's told in the largest unit it has two of, rounded down.
export function waitText(days: number) {
  const years = Math.floor(days / 365.25);
  if (years >= 2) return count(years, "year");
  const months = Math.floor(days / 30.44);
  return months >= 2 ? count(months, "month") : count(days, "day");
}

// The year's records as notes on the page (11i8), only those there are.
export function recordNotes({
  fastest,
  longest,
  longestBook,
  wait,
  biggestDay,
  busiestMonth,
  author,
  pagesPerDay,
}: YearRecords): RecordNote[] {
  const notes: (RecordNote | null)[] = [
    fastest && {
      name: "Fastest read",
      value: count(fastest.days, "day"),
      book: fastest.book,
    },
    longest && {
      name: "Longest read",
      value: count(longest.days, "day"),
      book: longest.book,
    },
    longestBook && {
      name: "Longest book",
      value: count(longestBook.pages, "page"),
      book: longestBook.book,
    },
    wait && {
      name: "Longest wait",
      value: waitText(wait.days),
      book: wait.book,
    },
    biggestDay && {
      name: "Biggest day",
      value: count(biggestDay.pages, "page"),
      book: biggestDay.book,
      detail: DAY_OF_YEAR.format(new Date(biggestDay.day)),
    },
    busiestMonth && {
      name: "Busiest month",
      value: count(busiestMonth.books, "book"),
      detail: MONTHS[busiestMonth.month],
    },
    author && {
      name: "Most read author",
      value: count(author.books, "book"),
      detail: author.name,
    },
    pagesPerDay === null
      ? null
      : {
          name: "Average",
          value: count(pagesPerDay, "page"),
          detail: "per day",
        },
  ];
  return notes.filter((note) => note !== null);
}
