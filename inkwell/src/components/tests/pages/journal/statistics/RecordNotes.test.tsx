import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { RecordNotes } from "@/components/pages/journal/statistics/RecordNotes";
import { yearRecords } from "@/server/stats/year-records.rules";
import type { YearRecords } from "@/types/stats.type";
import { expectAccessible } from "../../../a11y";

const NONE = yearRecords([], [], 2026);
const book = (title: string) => ({ id: title.toLowerCase(), title, coverUrl: null });
const show = (records: Partial<YearRecords>, year = 2026) => render(<RecordNotes year={year} current={2026} records={{ ...NONE, ...records }} />);
const notes = () => within(screen.getByRole("list", { name: "Records" })).getAllByRole("listitem");

it("has a note for each record, with a link to its book", async () => {
  show({
    fastest: { book: book("Emma"), days: 1 },
    longest: { book: book("Dune"), days: 48 },
    longestBook: { book: book("Dune"), pages: 1200 },
    wait: { book: book("Circe"), days: 1200 },
    biggestDay: { book: book("Emma"), day: "2026-06-06", pages: 212 },
    busiestMonth: { month: 6, books: 6 },
    author: { name: "Jane Austen", books: 4 },
    pagesPerDay: 38,
  });
  expect(notes().map((note) => note.textContent?.trim().replaceAll(/\s+/g, " "))).toEqual([
    "Fastest read 1 day Emma",
    "Longest read 48 days Dune",
    "Longest book 1,200 pages Dune",
    "Longest wait 3 years Circe",
    "Biggest day 212 pages Emma 6 June",
    "Busiest month 6 books July",
    "Most read author 4 books Jane Austen",
    "Average 38 pages per day",
  ]);
  expect(within(notes()[3]).getByRole("link", { name: "Circe" }).getAttribute("href")).toBe("/books/circe");
  await expectAccessible();
});

it("leaves out the records nobody has", () => {
  show({ longestBook: { book: book("Dune"), pages: 1 } });
  expect(notes().map((note) => note.textContent?.trim().replaceAll(/\s+/g, " "))).toEqual(["Longest book 1 page Dune"]);
});

it("says when there are none", async () => {
  show({}, 2020);
  expect(screen.getByText(/^No records in 2020\./)).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  await expectAccessible();
});
