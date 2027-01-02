import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ThenVsNow } from "@/components/pages/journal/statistics/ThenVsNow";
import type { YearFavorite } from "@/types/matrix.type";
import type { ThenVsNow as Comparison } from "@/types/stats.type";
import { expectAccessible } from "../../../a11y";

const COMPARED: Comparison = {
  books: { now: 3, before: 1, whole: 42 },
  pages: { now: 1200, before: 1500, whole: 14200 },
  missing: { now: [{ id: "b1", title: "Dune", coverUrl: null }], before: [] },
  formats: [{ of: "EBOOK", now: 3, before: 1 }, { of: null, now: 0, before: 1 }],
  genres: [{ of: "Fantasy", now: 2, before: 1 }, { of: null, now: 1, before: 0 }],
};
const favorite = (year: number, title: string): YearFavorite => ({ year, id: `b${year}`, title, authors: ["Jane Austen", "Ann Leckie"], coverUrl: null, genre: "Classics", trope: null });
const show = (year: number, fields: Partial<Comparison> = {}, favorites?: YearFavorite[]) =>
  render(
    <main>
      <h1>Then vs now</h1>
      <ThenVsNow year={year} current={2026} compared={{ ...COMPARED, ...fields }} favorites={favorites} />
    </main>,
  );
const lines = (name: string) =>
  within(screen.getByRole("list", { name })).getAllByRole("listitem").map((item) => item.querySelector(".sr-only")?.textContent);

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-06-10"), toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

it("compares books and pages up to this day, with the whole year before beside them", async () => {
  show(2026);
  expect(screen.getByText(/^2 books more by this day/).textContent).toBe("2 books more by this day · 42 in all of 2025");
  expect(screen.getByText(/^300 pages fewer/).textContent).toBe("300 pages fewer · 14,200 in all of 2025");
  const [before, now] = within(screen.getByRole("list", { name: "Books and pages" })).getAllByRole("listitem");
  expect(before.textContent).toBe("2025 1 book 1,500 pages");
  expect(now.textContent).toContain("2026 3 books 1,200");
  expect(within(now).getByRole("button")).toBeTruthy();
  expect(within(before).queryByRole("button")).toBeNull();
  await expectAccessible();
});

it("has a line for each format and genre, with both years", () => {
  show(2026);
  expect(lines("Formats")).toEqual(["Ebook: 1 in 2025, 3 in 2026", "Not owned: 1 in 2025, 0 in 2026"]);
  expect(lines("Genres")).toEqual(["Fantasy: 1 in 2025, 2 in 2026", "Other: 0 in 2025, 1 in 2026"]);
});

it("compares two whole years in a past notebook", () => {
  show(2025);
  expect(screen.getByText("2 books more")).toBeTruthy();
  expect(screen.queryByText(/in all of/)).toBeNull();
});

it("says when no pages are known to compare", async () => {
  show(2026, { pages: { now: 1200, before: null, whole: null } });
  expect(screen.getByText("no pages to compare")).toBeTruthy();
  expect(screen.getByText("unknown")).toBeTruthy();
  await expectAccessible();
});

it.each([
  [2026, /Next year, 2027 is compared here with 2026/],
  [2025, /nothing to compare 2025 with/],
  [2027, /Once 2027 starts, it's compared here with 2026/],
])("says why %i has nothing to compare", (year, text) => {
  show(year, { books: { now: 1, before: null, whole: null } });
  expect(screen.getByText(text)).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
});

const favorites = () => within(screen.getByRole("list", { name: "Books of the year" })).getAllByRole("listitem");

it("has the book of each year, with a link to it", async () => {
  show(2026, {}, [favorite(2026, "Emma"), favorite(2025, "Circe")]);
  const [before, now] = favorites();
  expect(before.textContent).toMatch(/^2025: .*Circe Jane Austen, Ann Leckie Classics/);
  expect(within(now).getByRole("link", { name: "Emma" }).getAttribute("href")).toBe("/books/b2026");
  await expectAccessible();
});

it.each([
  [2026, favorite(2025, "Circe"), 1, "2026: Not decided yet"],
  [2026, favorite(2026, "Emma"), 0, "2025: None chosen"],
  [2025, favorite(2024, "Circe"), 1, "2025: None chosen"],
])("says when one of the years of %i has no book", (year, one, place, text) => {
  show(year, {}, [one]);
  expect(favorites()[place].textContent).toBe(text);
});

it("leaves out the books of the year when neither has one", () => {
  show(2026);
  expect(screen.queryByText("Books of the year")).toBeNull();
});
