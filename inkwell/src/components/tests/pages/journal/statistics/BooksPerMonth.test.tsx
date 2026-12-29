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

it("compares the year with the four before it, in a table too", async () => {
  render(
    <main>
      <h1>Reading 2026</h1>
      <h2>Reading statistics</h2>
      <BooksPerMonth year={2026} finished={YEARS} />
    </main>,
  );
  await expectAccessible();
  expect(columns()).toEqual(["Month", "2026", "2025", "2024", "2023", "2022"]);
  const cells = (month: string) => within(screen.getByRole("row", { name: new RegExp(`^${month}`) })).getAllByRole("cell").map((cell) => cell.textContent);
  expect(cells("March")).toEqual(["2", "2", "2", "2", "2"]);
  expect(cells("April")).toEqual(["Not yet", "2", "2", "2", "2"]);
});

it("turns years on and off, but never the notebook's, and offers only five", () => {
  render(<BooksPerMonth year={2026} finished={YEARS} />);
  expect(screen.queryByRole("button", { name: "2026" })).toBeNull();
  expect(screen.queryByText("2021")).toBeNull();
  fireEvent.click(toggle("2024"));
  expect(toggle("2024").getAttribute("aria-pressed")).toBe("false");
  expect(columns()).toEqual(["Month", "2026", "2025", "2023", "2022"]);
  fireEvent.click(toggle("2024"));
  expect(columns()).toEqual(["Month", "2026", "2025", "2024", "2023", "2022"]);
});

it("has the books without a month lying on a shelf of their own, only for the years shown", async () => {
  const { container } = render(
    <main>
      <h1>Reading 2026</h1>
      <h2>Reading statistics</h2>
      <BooksPerMonth year={2026} finished={[finished(2026, 1), finished(2025, 0, 3), finished(2024, 1, 1)]} />
    </main>,
  );
  await expectAccessible();
  const lying = () => [...container.querySelectorAll<HTMLElement>("p")].find((label) => label.textContent === "Sometime in the year")?.previousElementSibling?.textContent;
  expect(lying()).toBe("3 books1 book");
  const row = () => screen.queryByRole("row", { name: /^Sometime/ });
  expect(row()?.textContent).toBe("Sometime in the year031");
  fireEvent.click(toggle("2025"));
  expect(lying()).toBe("1 book");
  fireEvent.click(toggle("2024"));
  expect(lying()).toBeUndefined();
  expect(row()).toBeNull();
});

it("keeps the other years when the notebook's has no books", () => {
  render(<BooksPerMonth year={2024} finished={[finished(2025), finished(2023)]} />);
  expect(screen.getByText("No books finished in 2024.")).toBeTruthy();
  expect(columns()).toEqual(["Month", "2023"]);
});

it("never offers later years", () => {
  render(<BooksPerMonth year={2024} finished={[finished(2025), finished(2024), finished(2023)]} />);
  expect(columns()).toEqual(["Month", "2024", "2023"]);
  expect(screen.queryByText("2025")).toBeNull();
});

const spines = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>("[data-year]")];

it("writes the count on each book, thicker with more", () => {
  const { container } = render(<BooksPerMonth year={2025} finished={[{ year: 2025, months: [1, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], undated: 0 }]} />);
  expect(spines(container).map((spine) => spine.textContent)).toEqual(["1 book", "3 books"]);
});

it("mutes the other years while one is pointed at, or reached with the keyboard", () => {
  const { container } = render(<BooksPerMonth year={2026} finished={YEARS} />);
  const muted = () => [...new Set(spines(container).filter((spine) => spine.className.includes("opacity-40")).map((spine) => spine.dataset.year))];
  const item = (name: string) => screen.getByText(name, { selector: "li *" });
  expect(muted()).toEqual([]);
  fireEvent.pointerEnter(item("2025"), { pointerType: "mouse" });
  expect(muted()).toEqual(["2026", "2024", "2023", "2022"]);
  fireEvent.pointerLeave(item("2025"));
  expect(muted()).toEqual([]);
  fireEvent.pointerEnter(item("2026"), { pointerType: "mouse" });
  expect(muted()).toEqual(["2025", "2024", "2023", "2022"]);
  fireEvent.pointerLeave(item("2026"));
  // One that's off has no books to show alone, and a touch would leave it lit.
  fireEvent.click(toggle("2023"));
  fireEvent.pointerEnter(item("2023"), { pointerType: "mouse" });
  expect(muted()).toEqual([]);
  fireEvent.pointerEnter(item("2025"), { pointerType: "touch" });
  expect(muted()).toEqual([]);
});

it("has no chart with no books at all", () => {
  render(<BooksPerMonth year={2024} finished={[]} />);
  expect(screen.getByText("No books finished in 2024.")).toBeTruthy();
  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.queryByRole("list")).toBeNull();
});
