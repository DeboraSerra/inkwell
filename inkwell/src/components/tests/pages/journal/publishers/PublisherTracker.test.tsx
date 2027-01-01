import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PublisherTracker } from "@/components/pages/journal/publishers/PublisherTracker";
import { expectAccessible } from "../../../a11y";

const drawers = () => screen.getAllByRole("button").map((drawer) => drawer.textContent);

it("has a drawer for each publisher, and says its whole name", async () => {
  const { container } = render(<PublisherTracker year={2026} current={2026} rows={[{ name: "Tor", count: 2, finished: [] }, { name: "Ace", count: 1, finished: [] }, { name: null, count: 9, finished: [] }]} />);
  expect(drawers()).toEqual(["Tor 2", "Ace 1", "No publisher 9"]);
  // The rest of the cabinet has no labels.
  expect(container.querySelectorAll("li[aria-hidden]")).toHaveLength(15);
  await expectAccessible();
  fireEvent.click(screen.getByRole("button", { name: "Ace 1" }));
  expect(within(await screen.findByRole("dialog", { name: "Ace" })).getByText("1 book finished in 2026")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "No publisher 9" }));
  expect(within(await screen.findByRole("dialog", { name: "No publisher" })).getByText(/add a publisher by editing/)).toBeTruthy();
});

it("lists those that don't fit in the last drawer, with their books", async () => {
  render(<PublisherTracker year={2026} current={2026} rows={Array.from({ length: 20 }, (_, index) => ({ name: `Press ${index}`, count: index === 17 ? 2 : 1, finished: [{ id: `b${index}`, title: `Book ${index}`, coverUrl: null, times: index === 17 ? 2 : 1 }] }))} />);
  expect(drawers()).toHaveLength(18);
  expect(drawers().at(-1)?.trim()).toBe("Other 3");
  fireEvent.click(screen.getByRole("button", { name: "Other 3" }));
  const others = within(await screen.findByRole("dialog", { name: "3 other publishers" }));
  expect(others.getAllByRole("paragraph").map((line) => line.textContent)).toEqual(["Press 17 2 books", "Press 18 1 book", "Press 19 1 book"]);
  expect(others.getAllByRole("link").map((book) => book.textContent)).toEqual(["Book 172 times", "Book 18", "Book 19"]);
  await expectAccessible();
});

it("says when nothing was finished", () => {
  render(<PublisherTracker year={2020} current={2026} rows={[]} />);
  expect(screen.getByText("No books finished in 2020.")).toBeTruthy();
});
