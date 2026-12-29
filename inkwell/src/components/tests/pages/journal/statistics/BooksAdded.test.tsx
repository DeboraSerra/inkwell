import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { BooksAdded } from "@/components/pages/journal/statistics/BooksAdded";
import type { AddedYear } from "@/types/stats.type";
import { expectAccessible } from "../../../a11y";

const added = (year: number, total: number, EBOOK: number, PHYSICAL = 0): AddedYear => ({ year, total, formats: { EBOOK, PHYSICAL, AUDIO: 0 } });
const show = (years: AddedYear[]) =>
  render(
    <main>
      <h1>Books added</h1>
      <BooksAdded year={2026} years={years} />
    </main>,
  );
const lines = (name: string) => within(screen.getByRole("list", { name })).getAllByRole("listitem").map((item) => item.textContent);

it("has a shelf for each year, with its total and a spine per book of each format", async () => {
  const { container } = show([added(2026, 3, 2, 2), added(2024, 1, 1)]);
  expect(lines("Years")).toEqual(["20263 books. Ebook: 2. Physical: 2", "20241 book. Ebook: 1"]);
  expect(container.querySelectorAll("[data-format=EBOOK] > span")).toHaveLength(3);
  expect(container.querySelectorAll("[data-format=PHYSICAL] > span")).toHaveLength(2);
  expect(lines("Formats")).toEqual(["Ebook", "Physical"]);
  expect(screen.queryByText(/Each spine/)).toBeNull();
  await expectAccessible();
});

it("says how many books a spine is when there are too many", async () => {
  const { container } = show([added(2026, 200, 200)]);
  expect(screen.getByText("Each spine is 5 books.")).toBeTruthy();
  expect(container.querySelectorAll("[data-format] > span")).toHaveLength(40);
  await expectAccessible();
});

it("keeps an empty shelf for a year with none", () => {
  show([added(2026, 0, 0), added(2025, 1, 1)]);
  expect(lines("Years")).toEqual(["20260 books", "20251 book. Ebook: 1"]);
});

it("says when there are no books at all", () => {
  show([added(2026, 0, 0)]);
  expect(screen.getByText("No books added yet.")).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
});

it("shows a format's books alone while the mouse is on it in the key", () => {
  const { container } = show([added(2026, 2, 1, 1)]);
  const muted = () => [...container.querySelectorAll<HTMLElement>("[data-format].opacity-40")].map((spine) => spine.dataset.format);
  const physical = within(screen.getByRole("list", { name: "Formats" })).getByText("Physical");
  fireEvent.pointerEnter(physical, { pointerType: "touch" });
  expect(muted()).toEqual([]);
  fireEvent.pointerEnter(physical, { pointerType: "mouse" });
  expect(muted()).toEqual(["EBOOK"]);
  fireEvent.pointerLeave(physical);
  expect(muted()).toEqual([]);
});

it("says how many books of a format a shelf has, with the mouse on them or a tap", () => {
  const { container } = show([added(2026, 3, 1, 2), added(2025, 4, 4)]);
  const [ebook, physical, older] = container.querySelectorAll("[data-format]");
  fireEvent.pointerEnter(physical, { pointerType: "mouse" });
  expect(screen.getByText("2 physical")).toBeTruthy();
  fireEvent.pointerLeave(physical, { pointerType: "mouse" });
  expect(screen.queryByText("2 physical")).toBeNull();

  const tap = (element: Element) => {
    fireEvent.pointerEnter(element, { pointerType: "touch" });
    fireEvent.pointerLeave(element, { pointerType: "touch" });
  };
  tap(ebook);
  expect(screen.getByText("1 ebook")).toBeTruthy();
  tap(older);
  expect(screen.queryByText("1 ebook")).toBeNull();
  expect(screen.getByText("4 ebooks")).toBeTruthy();
  tap(older);
  expect(screen.queryByText("4 ebooks")).toBeNull();
});
