import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { MonthCovers } from "@/components/pages/journal/statistics/MonthCovers";
import { expectAccessible } from "../../../a11y";

vi.mock("@/hooks/useToday", () => ({ useToday: () => "2026-03-10" }));

const months = (...counts: number[]) =>
  Array.from({ length: 12 }, (_, index) => ({
    month: `2026-${String(index + 1).padStart(2, "0")}`,
    books: Array.from({ length: counts[index] ?? 0 }, (_book, place) => ({ readId: `${index}-${place}`, id: `b${place}`, title: `Book ${place}`, coverUrl: null })),
  }));

it("has a shelf for each month, with the covers of its books, which opens them", async () => {
  render(<MonthCovers months={months(2, 0, 1)} undated={0} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(12);
  expect(screen.getAllByRole("button").map((shelf) => [shelf.getAttribute("aria-label"), shelf.querySelectorAll("img").length])).toEqual([["January: 2 books", 2], ["March: 1 book", 1]]);
  expect(screen.getAllByText("No books")).toHaveLength(1);
  expect(screen.getAllByText("Not yet")).toHaveLength(9);
  expect(screen.queryByText(/with no month/)).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "January: 2 books" }));
  const dialog = within(await screen.findByRole("dialog", { name: "January: 2 books" }));
  expect(dialog.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/books/b0", "/books/b1"]);
  await expectAccessible();
});

it("counts the books finished with no month known", () => {
  render(<MonthCovers months={months()} undated={1} />);
  expect(screen.getByText("And 1 book with no month")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
