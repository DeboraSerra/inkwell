import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BooksPerMonth } from "@/components/pages/journal/statistics/BooksPerMonth";
import type { FinishedYear } from "@/types/stats.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/hooks/useToday", () => ({ useToday: () => "2026-03-10" }));

const finished = (year: number, count = 2, undated = 0): FinishedYear => ({ year, months: Array.from({ length: 12 }, () => count), undated });
const YEARS = [2026, 2025, 2024, 2023, 2022, 2021].map((year) => finished(year));
const toggle = (name: string) => screen.getByRole("button", { name });
const columns = () => screen.getAllByRole("columnheader").map((header) => header.textContent);

it("compares the year with the three before it, in a table too", async () => {
  render(
    <main>
      <h1>Reading 2026</h1>
      <h2>Reading statistics</h2>
      <BooksPerMonth year={2026} finished={YEARS} />
    </main>,
  );
  await expectAccessible();
  expect(columns()).toEqual(["Month", "2025", "2024", "2023", "2026"]);
  const cells = (month: string) => within(screen.getByRole("row", { name: new RegExp(`^${month}`) })).getAllByRole("cell").map((cell) => cell.textContent);
  expect(cells("March")).toEqual(["2", "2", "2", "2"]);
  expect(cells("April")).toEqual(["2", "2", "2", "Not yet"]);
  expect(screen.queryByText(/only a year/)).toBeNull();
});

it("turns years on and off, up to five, but never the notebook's", () => {
  render(<BooksPerMonth year={2026} finished={YEARS} />);
  expect(screen.queryByRole("button", { name: "2026" })).toBeNull();
  expect(toggle("2021").getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(toggle("2021"));
  expect(columns()).toEqual(["Month", "2025", "2024", "2023", "2021", "2026"]);
  expect(toggle("2022")).toHaveProperty("disabled", true);
  expect(screen.getByText("Up to 5 years at once.")).toBeTruthy();
  fireEvent.click(toggle("2024"));
  expect(toggle("2022")).toHaveProperty("disabled", false);
  expect(columns()).toEqual(["Month", "2025", "2023", "2021", "2026"]);
});

it("says how many books have no month, and doesn't draw a year with only those", () => {
  const { unmount } = render(<BooksPerMonth year={2026} finished={[finished(2026, 1, 2), finished(2025, 0, 3)]} />);
  expect(screen.getByText("5 books have only a year, so they aren't here.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "2025" })).toBeNull();
  unmount();
  render(<BooksPerMonth year={2026} finished={[finished(2026, 1, 1)]} />);
  expect(screen.getByText("1 book has only a year, so it isn't here.")).toBeTruthy();
});

it("keeps the other years when the notebook's has no books", () => {
  render(<BooksPerMonth year={2024} finished={[finished(2025), finished(2023)]} />);
  expect(screen.getByText("No books finished in 2024.")).toBeTruthy();
  expect(columns()).toEqual(["Month", "2023"]);
  expect(toggle("2025").getAttribute("aria-pressed")).toBe("false");
});

it("has no chart with no books at all", () => {
  render(<BooksPerMonth year={2024} finished={[]} />);
  expect(screen.getByText("No books finished in 2024.")).toBeTruthy();
  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.queryByRole("list")).toBeNull();
});
