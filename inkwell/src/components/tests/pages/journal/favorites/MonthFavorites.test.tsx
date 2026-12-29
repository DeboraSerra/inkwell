import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MonthFavorites } from "@/components/pages/journal/favorites/MonthFavorites";
import { pickMonthBook } from "@/server/favorites/favorites.controller";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/favorites/favorites.controller", () => ({ pickMonthBook: vi.fn() }));

const book = (title: string) => ({ readId: `r-${title}`, id: `b-${title}`, title, coverUrl: null });
const [dune, emma, circe] = ["Dune", "Emma", "Circe"].map(book);
const FAVORITES = Array.from({ length: 12 }, (_, index) => ({ month: index + 1, pick: index === 0 ? dune : null, books: [[dune, emma], [circe]][index] ?? [] }));

const open = async (label: string, title: string) => {
  fireEvent.click(screen.getByRole("button", { name: label }));
  return within(await screen.findByRole("dialog", { name: title }));
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(pickMonthBook).mockResolvedValue({});
  render(<MonthFavorites year={2026} favorites={FAVORITES} compared={[1]} />);
});

it("shows the whole year, and only opens months with a finished book", async () => {
  const months = screen.getAllByRole("listitem");
  expect(months).toHaveLength(12);
  expect(screen.getAllByRole("button")).toHaveLength(2);
  expect(within(months[1]).getByText("Choose")).toBeTruthy();
  expect(months[8].textContent).toBe("SepSeptember: no books to choose from");
  expect(months[4].textContent).toContain("May");
  await expectAccessible();
});

it("asks for a month's book, and closes once picked", async () => {
  const info = await open("February: choose a book", "Which was your book of February?");
  expect(info.queryByRole("link")).toBeNull();
  expect(info.queryByText(/matrix/)).toBeNull();
  await expectAccessible();
  fireEvent.click(info.getByRole("button", { name: "Circe" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(pickMonthBook).toHaveBeenCalledExactlyOnceWith(2026, 2, "r-Circe");
});

it("links to the one picked, and offers the others in its place", async () => {
  const info = await open("January: Dune", "Book of January");
  expect(info.getByRole("link", { name: "Dune" }).getAttribute("href")).toBe("/books/b-Dune");
  expect(info.getAllByRole("button").map(({ textContent }) => textContent)).toEqual(["Emma"]);
  expect(info.getByText(/starts the matrix again for January/)).toBeTruthy();
  await expectAccessible();
  fireEvent.click(info.getByRole("button", { name: "Emma" }));
  await waitFor(() => expect(pickMonthBook).toHaveBeenCalledExactlyOnceWith(2026, 1, "r-Emma"));
});

it.each([[{ error: "No." }], [new Error("offline")]])("stays open when it can't be picked", async (problem) => {
  if (problem instanceof Error) vi.mocked(pickMonthBook).mockRejectedValue(problem);
  else vi.mocked(pickMonthBook).mockResolvedValue(problem);
  const info = await open("February: choose a book", "Which was your book of February?");
  fireEvent.click(info.getByRole("button", { name: "Circe" }));
  await waitFor(() => expect(info.getByRole("button", { name: "Circe" }).getAttribute("aria-disabled")).toBe("false"));
  expect(pickMonthBook).toHaveBeenCalled();
  expect(screen.getByRole("dialog", { name: "Which was your book of February?" })).toBeTruthy();
});
