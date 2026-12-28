import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SeriesTracker } from "@/components/pages/journal/series/SeriesTracker";
import { addSeries, bringUnfinishedSeries, chooseSeriesBooks, editSeries, loadSeriesLibrary, removeSeries } from "@/server/series/series.controller";
import type { TrackedSeries } from "@/types/series.type";
import { expectAccessible } from "../../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/server/series/series.controller", () => ({ addSeries: vi.fn(), editSeries: vi.fn(), removeSeries: vi.fn(), bringUnfinishedSeries: vi.fn(), loadSeriesLibrary: vi.fn(), chooseSeriesBooks: vi.fn() }));

const potter: TrackedSeries = { id: "s1", name: "Harry Potter", bookCount: 7, books: [] };
const withBooks: TrackedSeries = {
  ...potter,
  books: [
    { id: "b1", title: "Stone", square: 1, paint: "now", isInk: true, note: "Finished in 2026" },
    { id: "b2", title: "Chamber", square: 2, paint: "before", isInk: true, note: "Finished in 2020" },
    { id: "b4", title: "Goblet", square: 4, paint: null, isInk: false, note: "On your wishlist" },
  ],
};
const library = ["Stone", "Chamber", "Prisoner", "Goblet", "Phoenix", "Prince"].map((title, index) => ({ id: `b${index + 1}`, title, authors: ["J. K. Rowling"], coverUrl: null }));
const squaresOf = (name: string) => [...screen.getByRole("list", { name }).children] as HTMLElement[];
const show = (series = [potter], isLast = true) => render(<SeriesTracker year={2026} page={1} series={series} isLast={isLast} />);
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(loadSeriesLibrary).mockResolvedValue({ books: library });
});

describe("SeriesTracker", () => {
  it("draws a square for each book, and says how many are chosen and read", async () => {
    show([withBooks, { ...potter, id: "s2", name: "Sarah J. Maas", bookCount: 1 }]);
    expect(squaresOf("Harry Potter: 7 books, 3 chosen, 2 read")).toHaveLength(7);
    expect(squaresOf("Sarah J. Maas: 1 book, 0 chosen, 0 read")).toHaveLength(1);
    await expectAccessible();
  });

  it("paints what's read, stronger this year, and draws in ink what the reader has", () => {
    show([withBooks]);
    const [now, before, wished] = ["Book 1: Stone. Finished in 2026", "Book 2: Chamber. Finished in 2020", "Book 4: Goblet. On your wishlist"].map((name) => screen.getByRole("button", { name }));
    expect([now, before, wished].map((square) => /bg-anzac-\d00(?!\/)/.exec(square.className.replaceAll(/hover:\S+/g, ""))?.[0])).toEqual(["bg-anzac-400", "bg-anzac-200", undefined]);
    expect([now, before, wished].map((square) => square.parentElement?.className.includes("border-foreground"))).toEqual([true, true, false]);
  });

  it("opens the book from its square", async () => {
    show([withBooks]);
    click("Book 1: Stone. Finished in 2026");
    expect((await screen.findByRole("button", { name: "Open book" })).getAttribute("href")).toBe("/books/b1");
    expect(screen.getByText("Book 1 · Finished in 2026")).toBeTruthy();
    await expectAccessible();
    click("Change books");
    expect(await screen.findByRole("dialog", { name: "Books of Harry Potter" })).toBeTruthy();
  });

  it("has one stop for the keyboard among the empty squares, and none once it's full", () => {
    const { unmount } = show([withBooks]);
    expect(screen.getAllByRole("button", { name: "Choose books for Harry Potter" })).toHaveLength(1);
    expect(document.querySelectorAll("li li button[tabindex='-1']")).toHaveLength(3);
    unmount();
    show([{ ...withBooks, bookCount: 1, books: withBooks.books.slice(0, 1) }]);
    expect(screen.queryByRole("button", { name: /^Choose books/ })).toBeNull();
  });

  it("chooses books: takes one out, and the next fills its square", async () => {
    vi.mocked(chooseSeriesBooks).mockResolvedValue({ page: 1 });
    show([withBooks]);
    click("Choose books for Harry Potter");
    const ticked = await screen.findByRole("checkbox", { name: /Stone/ });
    expect(ticked.getAttribute("aria-checked")).toBe("true");
    await expectAccessible();
    click("Take out Stone");
    fireEvent.click(screen.getByRole("checkbox", { name: /Phoenix/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Prince/ }));
    expect(screen.getByText("4 of 7 squares have a book.")).toBeTruthy();
    click("Save");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(chooseSeriesBooks).toHaveBeenCalledExactlyOnceWith("s1", [
      { square: 1, bookId: "b5" },
      { square: 2, bookId: "b2" },
      { square: 3, bookId: "b6" },
      { square: 4, bookId: "b4" },
    ]);
  });

  it("adds a square for a book more than there are", async () => {
    show([{ ...potter, bookCount: 1 }]);
    click("Choose books for Harry Potter");
    fireEvent.click(await screen.findByRole("checkbox", { name: /Stone/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Chamber/ }));
    expect(screen.getByText("2 of 2 squares have a book.")).toBeTruthy();
  });

  it("keeps the dialog open when the books can't be saved, and says when they can't be loaded", async () => {
    vi.mocked(loadSeriesLibrary).mockResolvedValueOnce({ books: library }).mockRejectedValueOnce(new Error("offline"));
    vi.mocked(chooseSeriesBooks).mockResolvedValue({ error: "Not in your library anymore." });
    const { unmount } = show([withBooks]);
    click("Choose books for Harry Potter");
    await screen.findByRole("checkbox", { name: /Stone/ });
    click("Save");
    expect((await screen.findByRole("alert")).textContent).toBe("Not in your library anymore.");
    unmount();
    show([withBooks]);
    click("Choose books for Harry Potter");
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't be loaded/);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Save" }).disabled).toBe(true);
  });

  it.each([
    [13, 10, "8"],
    [21, 20, "10"],
  ])("puts the last line of %i squares on the right", (bookCount, first, column) => {
    show([{ ...potter, bookCount }]);
    const squares = squaresOf(`Harry Potter: ${bookCount} books, 0 chosen, 0 read`);
    expect(squares[first].style.gridColumnStart).toBe(column);
    expect(squares.filter(({ style }) => style.gridColumnStart)).toHaveLength(1);
  });

  it.each([7, 10, 20])("moves nothing when the lines are full, with %i", (bookCount) => {
    show([{ ...potter, bookCount }]);
    expect(squaresOf(`Harry Potter: ${bookCount} books, 0 chosen, 0 read`).some((square) => square.style.gridColumnStart)).toBe(false);
  });

  it("asks for the first one when there are none, and adds only on the last page", () => {
    const { unmount } = show([]);
    expect(screen.getByText(/Which series/)).toBeTruthy();
    unmount();
    show([potter], false);
    expect(screen.queryByRole("button", { name: "Add a series" })).toBeNull();
  });

  it("adds one, and goes to the page it's on", async () => {
    vi.mocked(addSeries).mockResolvedValue({ page: 2 });
    show();
    click("Add a series");
    await expectAccessible();
    type(/^Name/, "Bridgerton");
    type(/^Number of books/, "9");
    click("Add");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/journal/2026/series/2", { scroll: false }));
    expect(addSeries).toHaveBeenCalledWith(2026, { name: "Bridgerton", bookCount: "9" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps what was typed when it's refused, on the field to correct", async () => {
    vi.mocked(addSeries).mockResolvedValue({ error: "Too many.", field: "bookCount" });
    show();
    click("Add a series");
    type(/^Name/, "Discworld");
    type(/^Number of books/, "900");
    click("Add");
    expect(await screen.findByText("Too many.")).toBeTruthy();
    const count = screen.getByLabelText<HTMLInputElement>(/^Number of books/);
    expect(count.value).toBe("900");
    expect(count.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(count);
    expect(push).not.toHaveBeenCalled();
  });

  it("changes one from its name, and stays on its page", async () => {
    vi.mocked(editSeries).mockResolvedValue({ page: 1 });
    show();
    click("Edit Harry Potter");
    expect(screen.getByLabelText<HTMLInputElement>(/^Name/).value).toBe("Harry Potter");
    type(/^Number of books/, "8");
    click("Save");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(editSeries).toHaveBeenCalledWith("s1", { name: "Harry Potter", bookCount: "8" });
    expect(push).not.toHaveBeenCalled();
  });

  it("asks before removing one", async () => {
    vi.mocked(removeSeries).mockResolvedValue({});
    show();
    click("Edit Harry Potter");
    click("Remove series");
    const question = await screen.findByRole("alertdialog", { name: "Remove Harry Potter?" });
    await expectAccessible();
    expect(removeSeries).not.toHaveBeenCalled();
    fireEvent.click(within(question).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(removeSeries).toHaveBeenCalledExactlyOnceWith("s1"));
  });
});

describe("last year's unfinished series", () => {
  const offer = (series: TrackedSeries[] = []) => <SeriesTracker year={2027} page={1} series={series} isLast unfinished={2} />;
  const NAME = "Bring 2 unfinished from 2026";

  it("come over at a press, once, and the focus goes to the list", async () => {
    vi.mocked(bringUnfinishedSeries).mockResolvedValue({ count: 2 });
    const { rerender } = render(offer());
    await expectAccessible();
    click(NAME);
    click(NAME);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("list", { name: "Series in 2027" })));
    expect(bringUnfinishedSeries).toHaveBeenCalledExactlyOnceWith(2027);
    rerender(offer([potter]));
    expect(screen.queryByRole("button", { name: NAME })).toBeNull();
  });

  it("can be tried again when they couldn't", async () => {
    vi.mocked(bringUnfinishedSeries).mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ count: 2 });
    render(offer());
    click(NAME);
    await waitFor(() => expect(screen.getByRole("button", { name: NAME }).getAttribute("aria-disabled")).toBe("false"));
    click(NAME);
    await waitFor(() => expect(bringUnfinishedSeries).toHaveBeenCalledTimes(2));
  });

  it("aren't offered when there are none", () => {
    show([]);
    expect(screen.queryByRole("button", { name: /^Bring/ })).toBeNull();
  });
});
