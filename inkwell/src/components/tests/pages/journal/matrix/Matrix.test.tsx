import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MatrixPage } from "@/components/pages/journal/matrix/MatrixPage";
import { chooseBook } from "@/server/matrix/matrix.controller";
import { matrixPlaces } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixChoice } from "@/types/matrix.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/matrix/matrix.controller", () => ({ chooseBook: vi.fn() }));

const TITLES: Record<number, string> = { 1: "Dune", 3: "Emma", 4: "Circe" };
const matrixOf = (months: number[], choices: MatrixChoice[] = []): Matrix => ({
  books: months.map((month) => ({ month, book: { readId: `r${month}`, id: `b${month}`, title: TITLES[month], coverUrl: null } })),
  choices,
  places: matrixPlaces(months, choices),
});
const MATRIX = matrixOf([1, 3, 4], [{ pair: [1, 3], winner: 3 }]);
const CHOSEN = "January, Dune, or March, Emma: March";
const OPEN = "January, Dune, or April, Circe: not chosen yet";

const nameOf = (button: Element | null) => button?.getAttribute("aria-label") ?? button?.querySelector(".sr-only")?.textContent;

const open = async (label: string) => {
  fireEvent.click(screen.getByRole("button", { name: label }));
  return within(await screen.findByRole("dialog", { name: "Which did you like more?" }));
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(chooseBook).mockResolvedValue({});
});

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
  expect(screen.getByRole("button", { name: CHOSEN }).textContent).toBe("Mar");
  expect(screen.getByText("1 of 3 chosen")).toBeTruthy();
  await expectAccessible();
});

it("asks which was liked more, and closes once chosen", async () => {
  render(<MatrixPage year={2026} matrix={MATRIX} />);
  const popup = await open(OPEN);
  expect(popup.queryByRole("button", { pressed: true })).toBeNull();
  await expectAccessible();
  fireEvent.click(popup.getByRole("button", { name: /Circe/ }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(chooseBook).toHaveBeenCalledExactlyOnceWith(2026, "r4", "r1");
});

it("shows the one chosen, and changes it, saving nothing for the same one", async () => {
  render(<MatrixPage year={2026} matrix={MATRIX} />);
  const popup = await open(CHOSEN);
  fireEvent.click(popup.getByRole("button", { name: /Emma/, pressed: true }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(chooseBook).not.toHaveBeenCalled();
  fireEvent.click((await open(CHOSEN)).getByRole("button", { name: /Dune/, pressed: false }));
  await waitFor(() => expect(chooseBook).toHaveBeenCalledExactlyOnceWith(2026, "r1", "r3"));
});

it.each([[{ error: "No." }], [new Error("offline")]])("stays open when it can't be chosen", async (problem) => {
  if (problem instanceof Error) vi.mocked(chooseBook).mockRejectedValue(problem);
  else vi.mocked(chooseBook).mockResolvedValue(problem);
  render(<MatrixPage year={2026} matrix={MATRIX} />);
  const popup = await open(OPEN);
  fireEvent.click(popup.getByRole("button", { name: /Circe/ }));
  await waitFor(() => expect(popup.getByRole("button", { name: /Circe/ }).getAttribute("aria-disabled")).toBe("false"));
  expect(chooseBook).toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
});

it("shows a month's book, with a link to it", async () => {
  render(<MatrixPage year={2026} matrix={MATRIX} />);
  fireEvent.click(screen.getByRole("button", { name: "April: Circe" }));
  const popup = within(await screen.findByRole("dialog", { name: "Book of April" }));
  expect(popup.getByRole("link", { name: "Circe" }).getAttribute("href")).toBe("/books/b4");
  expect(popup.queryByRole("button")).toBeNull();
  await expectAccessible();
});

it("has the winner under the matrix, then the others by their wins", () => {
  const { rerender } = render(<MatrixPage year={2026} matrix={MATRIX} />);
  const others = () => within(screen.getByRole("list", { name: "The others, by wins" })).getAllByRole("listitem").map((line) => line.textContent);
  expect(screen.getByText("Winner so far: Emma")).toBeTruthy();
  expect(others()).toEqual(["2.Dune", "2.Circe"]);
  const all: MatrixChoice[] = [{ pair: [1, 3], winner: 3 }, { pair: [1, 4], winner: 4 }, { pair: [3, 4], winner: 4 }];
  rerender(<MatrixPage year={2026} matrix={matrixOf([1, 3, 4], all)} />);
  expect(screen.getByText("Winner: Circe")).toBeTruthy();
  expect(others()).toEqual(["2.Emma", "3.Dune"]);
  // Three in a circle share it, with no others.
  all[1] = { pair: [1, 4], winner: 1 };
  rerender(<MatrixPage year={2026} matrix={matrixOf([1, 3, 4], all)} />);
  expect(screen.getByText("Winners: Dune, Emma, Circe")).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  rerender(<MatrixPage year={2026} matrix={matrixOf([1, 3, 4])} />);
  expect(screen.queryByText(/Winner/)).toBeNull();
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
