import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { NumbersTable } from "@/components/pages/journal/statistics/NumbersTable";
import type { YearCounts, YearNumbers } from "@/types/stats.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/hooks/useToday", () => ({ useToday: () => "2026-03-10" }));

const counts = (books: number): YearCounts => ({ books, pages: books * 1000, rereads: 0, ebooks: books, audiobooks: 0, physical: 1, missing: [] });
const numbers: YearNumbers = { months: Array.from({ length: 12 }, () => counts(2)), undated: null, total: counts(24) };
const dune = { id: "d", title: "Dune", coverUrl: null };
const show = (fields: Partial<YearNumbers> = {}, year = 2026) =>
  render(
    <main>
      <h1>The year in numbers</h1>
      <NumbersTable year={year} numbers={{ ...numbers, ...fields }} />
    </main>,
  );
const row = (name: string) => within(screen.getByRole("row", { name: new RegExp(`(^| )${name}`) })).getAllByRole("cell").map((cell) => cell.textContent);

it("has a row for each month and the total, and leaves the months to come empty", async () => {
  show();
  expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual(["Month", "Books", "Pages", "Rereads", "Ebooks", "Audio", "Physical"]);
  expect(row("March")).toEqual(["2", "2,000", "–0", "2", "–0", "1"]);
  expect(row("April")).toEqual(["", "", "", "", "", ""]);
  expect(row("2026")).toEqual(["24", "24,000", "–0", "24", "–0", "1"]);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByRole("row", { name: /^Sometime/ })).toBeNull();
  await expectAccessible();
});

it("fills every month of a past year", () => {
  show({}, 2025);
  expect(row("December")).toEqual(["2", "2,000", "–0", "2", "–0", "1"]);
});

it("has a line for the books with only a year", () => {
  show({ undated: counts(3) });
  expect(row("Sometime in the year")).toEqual(["3", "3,000", "–0", "3", "–0", "1"]);
});

it("opens each month's own books with no page count, and those with only a year", async () => {
  const emma = { id: "e", title: "Emma", coverUrl: null };
  const months = numbers.months.map((month, index) => (index === 1 ? { ...month, missing: [dune] } : month));
  show({ months, undated: { ...counts(1), missing: [emma] }, total: { ...counts(24), missing: [dune, emma] } });
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
    "+1 missing a page count in February",
    "+1 missing a page count sometime in the year",
  ]);
  await expectAccessible();
  fireEvent.click(screen.getByRole("button", { name: "+1 missing a page count in February" }));
  const list = within(await screen.findByRole("dialog", { name: "No page count - 1 book" }));
  expect(list.getAllByRole("link").map((link) => link.textContent)).toEqual(["Dune"]);
});
