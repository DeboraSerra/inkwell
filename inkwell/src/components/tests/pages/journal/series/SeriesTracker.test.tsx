import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

  describe("putting the books in order", () => {
    const ROW = 40;
    const rows = () => [...screen.getByRole("list", { name: "Chosen books" }).children].map((row) => row.textContent);
    const grip = (title: string) => screen.getByRole("button", { name: `Move ${title}` });
    // jsdom has no layout: rows of 40px, in a list at the top of the window.
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(ROW);
      vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
        return [...(this.parentElement?.children ?? [])].indexOf(this) * ROW;
      });
    });
    afterEach(() => vi.restoreAllMocks());
    const open = async () => {
      show([{ ...withBooks, bookCount: 5 }]);
      click("Choose books for Harry Potter");
      await screen.findByRole("checkbox", { name: /Stone/ });
    };
    const point = (type: string, clientY: number, pointerId = 1) =>
      fireEvent(globalThis as unknown as Window, Object.assign(new MouseEvent(type, { clientY }), { pointerId }));

    it("drags one by its handle, over the empty squares too", async () => {
      vi.mocked(chooseSeriesBooks).mockResolvedValue({ page: 1 });
      await open();
      expect(rows()).toEqual(["1Stone", "2Chamber", "3Empty", "4Goblet", "5Empty"]);
      fireEvent.pointerDown(grip("Stone"), { button: 0, pointerId: 1, clientY: 10 });
      // Another finger moves nothing, and nor does stopping before a row's middle.
      point("pointermove", 190, 2);
      point("pointermove", 50);
      expect(rows()[0]).toBe("1Stone");
      point("pointermove", 110);
      expect(rows()).toEqual(["1Chamber", "2Empty", "3Stone", "4Goblet", "5Empty"]);
      point("pointermove", 55);
      point("pointerup", 55);
      expect(rows()).toEqual(["1Chamber", "2Stone", "3Empty", "4Goblet", "5Empty"]);
      // Let go.
      point("pointermove", 190);
      expect(rows()[1]).toBe("2Stone");
      click("Save");
      await waitFor(() => expect(chooseSeriesBooks).toHaveBeenCalledWith("s1", [
        { square: 1, bookId: "b2" },
        { square: 2, bookId: "b1" },
        { square: 4, bookId: "b4" },
      ]));
    });

    it("isn't dragged with the right button", async () => {
      await open();
      fireEvent.pointerDown(grip("Stone"), { button: 2, pointerId: 1, clientY: 10 });
      point("pointermove", 190);
      expect(rows()[0]).toBe("1Stone");
    });

    it("moves one with the arrows, saying where, and keeps the focus on it", async () => {
      await open();
      grip("Stone").focus();
      await expectAccessible();
      fireEvent.keyDown(grip("Stone"), { key: "ArrowUp" });
      expect(rows()[0]).toBe("1Stone");
      fireEvent.keyDown(grip("Stone"), { key: "ArrowDown" });
      expect(rows().slice(0, 2)).toEqual(["1Chamber", "2Stone"]);
      expect(screen.getByText("Stone: square 2 of 5")).toBeTruthy();
      expect(document.activeElement).toBe(grip("Stone"));
      fireEvent.keyDown(grip("Goblet"), { key: "ArrowDown" });
      fireEvent.keyDown(grip("Goblet"), { key: "ArrowDown" });
      expect(rows().at(-1)).toBe("5Goblet");
    });
  });

  it("scrolls as much as the books above grew by, so what's ticked stays put", async () => {
    show([withBooks]);
    click("Choose books for Harry Potter");
    const checkbox = await screen.findByRole("checkbox", { name: /Phoenix/ });
    const row = checkbox.closest("li") as HTMLElement;
    vi.spyOn(row, "getBoundingClientRect").mockReturnValueOnce({ top: 300 } as DOMRect).mockReturnValue({ top: 340 } as DOMRect);
    const dialog = screen.getByRole("dialog");
    dialog.scrollTop = 100;
    fireEvent.click(checkbox);
    expect(dialog.scrollTop).toBe(140);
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
    expect(addSeries).toHaveBeenCalledWith(2026, { name: "Bridgerton", bookCount: "9", books: [] });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  // Opens the second dialog from the first, ticks the books and goes back.
  const chooseWhileAdding = async (number: string, titles: string[]) => {
    vi.mocked(addSeries).mockResolvedValue({ page: 1 });
    show();
    click("Add a series");
    type(/^Name/, "Discworld");
    type(/^Number of books/, number);
    click("Choose books");
    const dialog = within(await screen.findByRole("dialog", { name: "Choose books" }));
    for (const title of titles) fireEvent.click(await dialog.findByRole("checkbox", { name: new RegExp(title) }));
    return dialog;
  };
  const done = async () => {
    click("Done");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Choose books" })).toBeNull());
  };
  const number = () => screen.getByLabelText<HTMLInputElement>(/^Number of books/).value;
  const inOrder = (...ids: string[]) => ids.map((bookId, index) => ({ square: index + 1, bookId }));

  it("chooses the books while adding, with no number needed", async () => {
    const dialog = await chooseWhileAdding("", ["Stone", "Chamber", "Prisoner"]);
    await expectAccessible();
    // No empty square is left behind.
    fireEvent.click(dialog.getByRole("button", { name: "Take out Stone" }));
    expect(dialog.getByText("2 books chosen.")).toBeTruthy();
    await done();
    expect(addSeries).not.toHaveBeenCalled();
    expect(screen.getByLabelText<HTMLInputElement>(/^Name/).value).toBe("Discworld");
    expect(screen.getByText("2 books chosen")).toBeTruthy();
    expect(number()).toBe("");
    await expectAccessible();
    click("Add");
    await waitFor(() => expect(addSeries).toHaveBeenCalledExactlyOnceWith(2026, { name: "Discworld", bookCount: "", books: inOrder("b2", "b3") }));
  });

  it("raises the number to the books chosen, and never lowers it", async () => {
    await chooseWhileAdding("2", ["Stone", "Chamber", "Prisoner"]);
    await done();
    expect(number()).toBe("3");
    type(/^Number of books/, "12");
    click("Change books");
    expect(await screen.findByText("3 of 12 squares have a book.")).toBeTruthy();
    await done();
    expect(number()).toBe("12");
  });

  it("forgets what was ticked when the second dialog is cancelled, and keeps the first", async () => {
    const dialog = await chooseWhileAdding("5", ["Stone"]);
    fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Choose books" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Add a series" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Choose books" })).toBeTruthy();
    expect(number()).toBe("5");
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
