import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MatrixPage } from "@/components/pages/journal/matrix/MatrixPage";
import { matrixPlaces } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixChoice } from "@/types/matrix.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/matrix/matrix.controller", () => ({ chooseBook: vi.fn() }));

const TITLES: Record<number, string> = { 1: "Dune", 3: "Emma", 4: "Circe" };
const matrixOf = (months: number[], choices: MatrixChoice[] = [], available = months): Matrix => ({
  available,
  books: months.map((month) => ({ month, book: { readId: `r${month}`, id: `b${month}`, title: TITLES[month], coverUrl: null } })),
  choices,
  places: matrixPlaces(months, choices),
});
const MATRIX = matrixOf([1, 3, 4], [{ pair: [1, 3], winner: 3 }]);
const CHOSEN = "January, Dune, or March, Emma: March";
const OPEN = "January, Dune, or April, Circe: not chosen yet";

const nameOf = (button: Element | null) => button?.getAttribute("aria-label") ?? button?.querySelector(".sr-only")?.textContent;

it("has a row for every month, and squares only between those with a book", async () => {
  render(<MatrixPage year={2026} matrix={MATRIX} />);
  const rows = within(screen.getByRole("grid", { name: "Matrix of 2026" })).getAllByRole("row");
  expect(rows).toHaveLength(13);
  const wins = within(rows[12]);
  expect(wins.getByRole("rowheader", { name: "wins" })).toBeTruthy();
  expect(wins.getAllByRole("cell").flatMap((cell) => cell.textContent || [])).toEqual(["January: 0", "March: 1", "April: 0"]);
  expect(within(rows[2]).getByRole("rowheader", { name: "March: Emma" })).toBeTruthy();
  expect(within(rows[1]).getByRole("rowheader", { name: "February: no book yet" })).toBeTruthy();
  expect(screen.getAllByRole("button").map(nameOf)).toEqual([
    "January: Dune",
    CHOSEN,
    "March: Emma",
    OPEN,
    "March, Emma, or April, Circe: not chosen yet",
    "April: Circe",
  ]);
  expect(screen.getByRole("button", { name: CHOSEN }).querySelector("[aria-hidden]")?.textContent).toBe("Mar");
  expect(screen.getByText("1 of 3 chosen")).toBeTruthy();
  await expectAccessible();
});

it("has a row only for the months with a finished book in a past year, picked or not", async () => {
  render(<MatrixPage year={2025} matrix={matrixOf([1, 3, 4], MATRIX.choices, [1, 3, 4, 9])} isPast />);
  const rows = within(screen.getByRole("grid", { name: "Matrix of 2025" })).getAllByRole("row");
  expect(rows).toHaveLength(5);
  expect(rows.slice(0, 4).map((row) => within(row).getByRole("rowheader").querySelector(".sr-only")?.textContent)).toEqual(["January: Dune", "March: Emma", "April: Circe", "September: no book yet"]);
  expect(within(rows[4]).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["January: 0", "March: 1", "April: 0", ""]);
  await expectAccessible();
});

it("shows a month's book, with a link to it", async () => {
  render(<MatrixPage year={2026} matrix={MATRIX} />);
  fireEvent.click(screen.getByRole("button", { name: "April: Circe" }));
  const popup = within(await screen.findByRole("dialog", { name: "Book of April" }));
  expect(popup.getByRole("link", { name: "Circe" }).getAttribute("href")).toBe("/books/b4");
  expect(popup.queryByRole("button")).toBeNull();
  await expectAccessible();
});

it("has every book's wins under the matrix, most first", () => {
  const { rerender } = render(<MatrixPage year={2026} matrix={MATRIX} />);
  const wins = (name: string) => within(screen.getByRole("list", { name })).getAllByRole("listitem").map((line) => line.textContent);
  expect(wins("Wins so far")).toEqual(["Emma: 1", "Dune: 0", "Circe: 0"]);
  const all: MatrixChoice[] = [{ pair: [1, 3], winner: 3 }, { pair: [1, 4], winner: 4 }, { pair: [3, 4], winner: 4 }];
  rerender(<MatrixPage year={2026} matrix={matrixOf([1, 3, 4], all)} />);
  expect(wins("Wins")).toEqual(["Circe: 2", "Emma: 1", "Dune: 0"]);
  rerender(<MatrixPage year={2026} matrix={matrixOf([1, 3, 4])} />);
  expect(screen.queryByRole("list")).toBeNull();
});

it("is one stop for the keyboard, moved through with the arrows", () => {
  render(<MatrixPage year={2026} matrix={MATRIX} />);
  const stops = () => screen.getAllByRole("button").filter((button) => button.tabIndex === 0);
  expect(stops().map(nameOf)).toEqual(["January: Dune"]);
  stops()[0].focus();
  expect(fireEvent.keyDown(stops()[0], { key: "ArrowDown" })).toBe(false);
  expect(nameOf(document.activeElement)).toBe(CHOSEN);
  expect(fireEvent.keyDown(stops()[0], { key: "ArrowDown" })).toBe(false);
  expect(nameOf(document.activeElement)).toBe(OPEN);
  expect(stops()).toEqual([document.activeElement]);
  expect(fireEvent.keyDown(stops()[0], { key: "ArrowDown", altKey: true })).toBe(true);
});

it.each([[[]], [[1]]])("asks for the books of the months first with those of %j", async (months) => {
  render(<MatrixPage year={2026} matrix={matrixOf(months)} />);
  expect(screen.getByRole("link", { name: "Pick the books of two months first" }).getAttribute("href")).toBe("/journal/2026/favorites");
  expect(screen.queryAllByRole("button")).toHaveLength(months.length);
  await expectAccessible();
});
