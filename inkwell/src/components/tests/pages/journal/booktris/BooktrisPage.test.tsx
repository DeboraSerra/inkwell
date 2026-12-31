import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { BooktrisPage } from "@/components/pages/journal/booktris/BooktrisPage";
import { booktris } from "@/server/stats/booktris.rules";
import { expectAccessible } from "../../../a11y";

const read = (id: string, title: string, genre: string | null) => ({ id, genre, bands: { month: 0, days: 0, pages: 0, genre: 0 }, book: { id: `book-${id}`, title }, days: 1, pages: 90 });
const pieces = () => within(screen.getByRole("list", { name: /^Booktris of 2026/ })).queryAllByRole("button");

it("has each genre's piece, and a piece for each book", async () => {
  render(<BooktrisPage year={2026} mosaic={{ genres: ["Romance", "Fantasy"], squares: [read("a", "Emma", "Romance"), read("b", "Dune", "Fantasy"), read("c", "Notes", null)] }} />);
  expect(within(screen.getByRole("list", { name: "Piece of each genre" })).getAllByRole("listitem").map((line) => line.textContent)).toEqual(["Romance", "Fantasy", "Other"]);
  expect(pieces().map((piece) => piece.getAttribute("aria-label"))).toEqual(["Emma. Romance", "Dune. Fantasy", "Notes. No genre"]);
  expect(screen.getByText(/Stacks finished/).textContent).toBe("Stacks finished: 0");
  await expectAccessible();
  fireEvent.click(pieces()[1]);
  expect((await screen.findByRole("link", { name: "Dune" })).getAttribute("href")).toBe("/books/book-b");
});

it("is one stop for the keyboard, moved through with the arrows", () => {
  render(<BooktrisPage year={2026} mosaic={{ genres: ["Romance"], squares: [read("a", "Emma", "Romance"), read("b", "Dune", "Romance")] }} />);
  expect(pieces().map((piece) => piece.tabIndex)).toEqual([0, -1]);
  pieces()[0].focus();
  fireEvent.keyDown(pieces()[0], { key: "ArrowRight" });
  expect(document.activeElement).toBe(pieces()[1]);
  expect(pieces().map((piece) => piece.tabIndex)).toEqual([-1, 0]);
});

const books = (count: number) => ({ genres: ["A"], squares: Array.from({ length: count }, (_, index) => read(`${index}`, `Book ${index}`, "A")) });
// How many books finish a stack: a hundred are past the first, and the rest are on the next.
const full = () => 100 - booktris(books(100)).pieces.length;
const show = (count: number) =>
  render(
    <PageStateProvider state='shown'>
      <BooktrisPage year={2026} mosaic={books(count)} />
    </PageStateProvider>,
  );

it("has fireworks while the stack is done, and an empty board with the next book", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const last = full();
  const almost = show(last - 1);
  expect(document.querySelector("canvas")).toBeNull();
  const drawn = () => [...document.querySelectorAll<SVGElement>("[data-piece]")];
  const animated = (name: string) => drawn().filter((piece) => piece.getAttribute("class")?.includes(name)).length;
  expect([animated("piece-fall"), animated("square-pop")]).toEqual([1, 0]);
  almost.unmount();
  const done = show(last);
  expect(document.querySelector("canvas")).toBeTruthy();
  expect(screen.getByText("Stack 1 finished!")).toBeTruthy();
  // Every piece pops up in turn, and the page fades behind the fireworks.
  expect([animated("piece-fall"), animated("square-pop")]).toEqual([0, last]);
  expect(drawn()[0].style.animationDelay).toBe("0ms");
  expect(Number.parseInt(drawn()[last - 1].style.animationDelay, 10)).toBeGreaterThan(1000);
  expect(screen.getByRole("list", { name: "Piece of each genre" }).className).toContain("animate-mosaic-fade");
  done.unmount();
  show(last + 1);
  expect(document.querySelector("canvas")).toBeNull();
  expect(pieces()).toHaveLength(1);
  expect(screen.getByText(/Stacks finished/).textContent).toBe("Stacks finished: 1");
});

it("is a blank board with no books", async () => {
  render(<BooktrisPage year={2026} mosaic={{ genres: [], squares: [] }} />);
  expect(screen.getByRole("list", { name: "Booktris of 2026: 0 books finished" })).toBeTruthy();
  await expectAccessible();
});
