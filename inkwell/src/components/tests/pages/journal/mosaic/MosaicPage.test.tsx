import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { MosaicPage } from "@/components/pages/journal/mosaic/MosaicPage";
import type { MosaicSquare } from "@/types/stats.type";
import { expectAccessible } from "../../../a11y";

const bands = { month: 2, days: 11, pages: 8, genre: 9 };
const square = (index: number, more: Partial<MosaicSquare> = {}): MosaicSquare => ({
  id: `read-${index}`,
  bands,
  book: { id: `book-${index}`, title: `Book ${index}` },
  days: 15,
  pages: 512,
  genre: "Poetry",
  ...more,
});
const squares = (count: number) => Array.from({ length: count }, (_, index) => square(index));
const fills = (drawn: Element) => [...drawn.querySelectorAll("path")].map((path) => path.style.fill);
const button = (index: number) => screen.getByRole("button", { name: new RegExp(`^Book ${index}\\.`) });

it.each([0, 1, 62, 88])("is a full page of squares with %i books, that many colored", async (count) => {
  const { container } = render(<MosaicPage year={2026} squares={squares(count)} finished={count} />);
  const mosaic = screen.getByLabelText(`Mosaic of 2026: ${count} ${count === 1 ? "book" : "books"} finished`);
  expect(container.querySelectorAll("g")).toHaveLength(88);
  expect(container.querySelectorAll("[data-filled]")).toHaveLength(count);
  expect(within(mosaic).queryAllByRole("button")).toHaveLength(count);
  expect(within(mosaic).queryAllByText("Not read yet")).toHaveLength(88 - count);
  await expectAccessible();
});

it("colors the triangles by the key, and leaves what isn't known blank", () => {
  const { container } = render(<MosaicPage year={2026} squares={[square(0), square(1, { bands: { ...bands, days: null } })]} finished={2} />);
  const [first, second, third] = container.querySelectorAll("g");
  expect(fills(first)).toEqual(["var(--mosaic-month-3)", "var(--mosaic-days-12)", "var(--mosaic-pages-9)", "var(--mosaic-genre-10)"]);
  expect(fills(second)[1]).toBe("var(--background)");
  expect(new Set(fills(third))).toEqual(new Set(["var(--background)"]));
});

it("says which book a square is, and its details", async () => {
  render(<MosaicPage year={2026} squares={squares(3)} finished={3} />);
  expect(button(1).getAttribute("aria-label")).toBe("Book 1. Month finished: March, Days it took: 15 days, Pages: 512, Genre: Poetry");
  fireEvent.click(button(1));
  const info = within(await screen.findByRole("dialog", { name: "Book 1" }));
  expect(info.getByRole("link", { name: "Book 1" }).getAttribute("href")).toBe("/books/book-1");
  expect(info.getAllByRole("definition").map(({ textContent }) => textContent)).toEqual(["March", "15 days", "512", "Poetry"]);
  await expectAccessible();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
});

const hover = (index: number) => {
  fireEvent.pointerEnter(button(index), { pointerType: "mouse" });
  fireEvent.mouseEnter(button(index));
  fireEvent.mouseMove(button(index));
};

it("opens on hover, and lets the mouse through to the squares under it", async () => {
  render(<MosaicPage year={2026} squares={squares(3)} finished={3} />);
  hover(2);
  const info = await screen.findByRole("dialog", { name: "Book 2" });
  expect(info.className).toContain("pointer-events-none");
  expect(info.parentElement?.className).toContain("pointer-events-none");
});

it("stays on a clicked square while others are hovered", async () => {
  render(<MosaicPage year={2026} squares={squares(3)} finished={3} />);
  fireEvent.click(button(1));
  const info = await screen.findByRole("dialog", { name: "Book 1" });
  expect(info.className).not.toContain("pointer-events-none");
  hover(2);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(screen.queryByRole("dialog", { name: "Book 2" })).toBeNull();
  expect(screen.getByRole("dialog", { name: "Book 1" })).toBeTruthy();
});

it("says what isn't known", () => {
  const unknown = { bands: { month: null, days: null, pages: null, genre: null }, days: null, pages: null, genre: null };
  render(<MosaicPage year={2026} squares={[square(0, unknown)]} finished={1} />);
  expect(button(0).getAttribute("aria-label")).toBe("Book 0. Month finished: Not known, Days it took: Not known, Pages: Not known, Genre: Not known");
});

it("is one stop for the keyboard, moved with the arrows", () => {
  render(<MosaicPage year={2026} squares={squares(20)} finished={20} />);
  const stops = () => screen.getAllByRole("button").filter(({ tabIndex }) => tabIndex === 0);
  expect(stops()).toEqual([button(0)]);
  button(0).focus();
  const press = (key: string) => fireEvent.keyDown(document.activeElement as Element, { key });
  for (const [key, place] of [["ArrowLeft", 0], ["ArrowUp", 0], ["End", 7], ["ArrowRight", 8], ["ArrowLeft", 7], ["ArrowDown", 15], ["ArrowDown", 15], ["Home", 8], ["ArrowDown", 16], ["End", 19], ["ArrowRight", 19], ["ArrowUp", 11]] as const) {
    press(key);
    expect(document.activeElement).toBe(button(place));
    expect(stops()).toEqual([button(place)]);
  }
});
