import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { ReadingList } from "@/components/pages/journal/reading-list/ReadingList";
import type { ListedRead } from "@/types/reading-list.type";
import { expectAccessible } from "../../../a11y";

const read = (id: string, fields: Partial<ListedRead> = {}): ListedRead => ({ id, bookId: `book-${id}`, title: "Emma", authors: ["Jane Austen"], started: "1 Feb", finished: "15 Feb", rating: 9, ...fields });

it("has a line for each read, which opens its book", async () => {
  const { container } = render(<ReadingList year={2026} card={2} total={11} reads={[read("r1"), read("r2", { title: "Good Omens", authors: ["Terry Pratchett", "Neil Gaiman"], started: null })]} />);
  const lines = within(screen.getByRole("list", { name: "Finished books" })).getAllByRole("link");
  expect(lines.map((line) => line.getAttribute("href"))).toEqual(["/books/book-r1", "/books/book-r2"]);
  expect(screen.getByRole("link", { name: "Finished 15 Feb from 1 Feb Emma Jane Austen" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Finished 15 Feb Good Omens Terry Pratchett, Neil Gaiman" })).toBeTruthy();
  expect(screen.getByText("Card no. 2")).toBeTruthy();
  expect(screen.getByText("11 books")).toBeTruthy();
  expect(container.querySelectorAll("[data-rating='9']")).toHaveLength(2);
  // Ruled down to its eighth line.
  expect(container.querySelectorAll("ol > li")).toHaveLength(8);
  await expectAccessible();
});

it("says when nothing was finished, on an empty card", async () => {
  const { container } = render(<ReadingList year={2026} card={1} total={0} reads={[]} />);
  expect(screen.getByText(/^No books finished/)).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
  expect(container.querySelectorAll("ol > li")).toHaveLength(8);
  await expectAccessible();
});
