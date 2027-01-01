import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MonthFavorites } from "@/components/pages/journal/favorites/MonthFavorites";
import { pickMonthBook } from "@/server/favorites/favorites.controller";
import { matrixPlaces } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixChoice } from "@/types/matrix.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/favorites/favorites.controller", () => ({ pickMonthBook: vi.fn() }));

const book = (title: string) => ({ readId: `r-${title}`, id: `b-${title}`, title, coverUrl: null });
const [dune, emma, circe] = ["Dune", "Emma", "Circe"].map(book);
const FAVORITES = Array.from({ length: 12 }, (_, index) => ({ month: index + 1, pick: index === 0 ? dune : null, books: [[dune, emma], [circe]][index] ?? [] }));

const open = async (label: string, title: string) => {
  fireEvent.click(screen.getByRole("button", { name: label }));
  return within(await screen.findByRole("dialog", { name: title }));
};

const matrixOf = (choices: MatrixChoice[]): Matrix => ({
  available: [],
  books: [dune, emma, circe].map((one, index) => ({ month: index + 1, book: one })),
  choices,
  places: matrixPlaces([1, 2, 3], choices),
});
const COMPARED = matrixOf([{ pair: [1, 2], winner: 1 }]);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(pickMonthBook).mockResolvedValue({});
  render(<MonthFavorites year={2026} favorites={FAVORITES} matrix={COMPARED} />);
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

// Over, so three books are all it will have.
const show = (choices: MatrixChoice[], year = 2020) => {
  cleanup();
  const favorites = FAVORITES.map((favorite, index) => {
    const pick = [dune, emma, circe][index] ?? null;
    return { ...favorite, pick, books: pick ? [pick] : [] };
  });
  render(<MonthFavorites year={year} favorites={favorites} matrix={matrixOf(choices)} />);
};
const WON: MatrixChoice[] = [{ pair: [1, 2], winner: 2 }, { pair: [1, 3], winner: 3 }, { pair: [2, 3], winner: 2 }];
const months = () => screen.getAllByRole("button").map((button) => button.querySelector(".sr-only")?.textContent);
// The matrix opens from the sidebar, the contents and by turning the page, not from here (F12).
const expectNoMatrix = () => {
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.queryByText(/matrix/i)).toBeNull();
};

it("marks the book of the year on its string alone", async () => {
  show(WON);
  expect(months()).toEqual(["January: Dune", "February: Emma, the book of the year", "March: Circe"]);
  expect(screen.queryByText(/^Book of the year/)).toBeNull();
  expectNoMatrix();
  await expectAccessible();
});

it("follows a choice that changes the winner", () => {
  show([WON[0], WON[1], { pair: [2, 3], winner: 3 }]);
  expect(months()).toEqual(["January: Dune", "February: Emma", "March: Circe, the book of the year"]);
});

it.each([
  ["pairs are left", WON.slice(0, 1), 2020],
  ["the first place is shared", [WON[0], { pair: [1, 3], winner: 1 }, { pair: [2, 3], winner: 3 }] as MatrixChoice[], 2020],
  ["more books can come", WON, 2999],
])("has no book of the year while %s, and doesn't ask for the matrix", (_, choices, year) => {
  show(choices, year);
  expect(months()).toEqual(["January: Dune", "February: Emma", "March: Circe"]);
  expectNoMatrix();
});
