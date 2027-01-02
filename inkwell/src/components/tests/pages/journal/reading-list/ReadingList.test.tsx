import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { ReadingList } from "@/components/pages/journal/reading-list/ReadingList";
import type { ListedRead } from "@/types/reading-list.type";
import { expectAccessible } from "../../../a11y";

const read = (id: string, fields: Partial<ListedRead> = {}): ListedRead => ({ id, bookId: `book-${id}`, title: "Emma", authors: ["Jane Austen"], formats: [], started: "1 Feb", finished: "15 Feb", rating: 9, ...fields });

it("has a line for each read, which opens its review", async () => {
  const { container } = render(<ReadingList year={2026} current={2026} card={2} total={11} reads={[read("r1"), read("r2", { title: "Good Omens", authors: ["Terry Pratchett", "Neil Gaiman"], started: null, rating: null })]} />);
  const lines = within(screen.getByRole("list", { name: "Finished books" })).getAllByRole("link");
  expect(lines.map((line) => line.getAttribute("href"))).toEqual(["/journal/2026/reviews/r1", "/journal/2026/reviews/r2"]);
  expect(screen.getByRole("link", { name: "Finished 15 Feb from 1 Feb Emma Jane Austen 4 and a half stars" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Finished 15 Feb Good Omens Terry Pratchett, Neil Gaiman Not rated" })).toBeTruthy();
  expect(screen.getByText("Card no. 2")).toBeTruthy();
  expect(screen.getByText("9–11 of 11")).toBeTruthy();
  expect(container.querySelectorAll("[data-rating]")).toHaveLength(1);
  // Ruled down to its eighth line.
  expect(container.querySelectorAll("ol > li")).toHaveLength(8);
  await expectAccessible();
});

it("opens the book's page when the notebook has no reviews", () => {
  render(<ReadingList year={2026} current={2026} card={1} total={1} reads={[read("r1")]} hasReviews={false} />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/books/book-r1");
});

it("has an icon of each format above the stars, said in words", async () => {
  const { container } = render(<ReadingList year={2026} current={2026} card={1} total={3} reads={[read("r1", { formats: ["PHYSICAL"] }), read("r2", { formats: ["AUDIO", "PHYSICAL", "EBOOK"] }), read("r3")]} />);
  const names = screen.getAllByRole("link").map((line) => line.textContent?.replaceAll(/\s+/g, " ").trim());
  expect(names).toEqual(["Physical ", "Ebook, Physical, Audiobook ", ""].map((formats) => `Finished 15 Feb from 1 Feb Emma ${formats}Jane Austen 4 and a half stars`));
  expect([...container.querySelectorAll("a")].map((line) => line.querySelectorAll("[aria-hidden]:not([data-rating]) > svg:not([data-rating] svg)").length)).toEqual([1, 3, 0]);
  await expectAccessible();
});

it.each([
  [1, 1, "1 of 1", "Book 1 of 1"],
  [1, 8, "1–8 of 8", "Books 1 to 8 of 8"],
  [2, 9, "9 of 9", "Book 9 of 9"],
  [1, 71, "1–8 of 71", "Books 1 to 8 of 71"],
  [9, 71, "65–71 of 71", "Books 65 to 71 of 71"],
])("says which books are on card %i of %i books", (card, total, shown, said) => {
  render(<ReadingList year={2020} current={2026} card={card} total={total} reads={[read("r1")]} />);
  expect(screen.getByText(shown).getAttribute("aria-hidden")).toBe("true");
  expect(screen.getByText(said).className).toBe("sr-only");
});

it("says when nothing was finished, on an empty card", async () => {
  const { container } = render(<ReadingList year={2026} current={2026} card={1} total={0} reads={[]} />);
  expect(screen.getByText(/^No books finished/)).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getByText("0 books")).toBeTruthy();
  expect(container.querySelectorAll("ol > li")).toHaveLength(8);
  await expectAccessible();
});
