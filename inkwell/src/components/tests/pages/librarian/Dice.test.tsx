import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dice } from "@/components/pages/librarian/Dice";
import { loadDiceBooks, rollDice } from "@/server/librarian/librarian.controller";
import { changeBookStatus } from "@/server/library/library.controller";
import type { PickedBook } from "@/types/librarian.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/librarian/librarian.controller", () => ({ loadDiceBooks: vi.fn(), rollDice: vi.fn() }));
vi.mock("@/server/library/library.controller", () => ({ changeBookStatus: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/hooks/use-books-context", () => ({ useBooksContext: () => ({ refresh: vi.fn() }) }));

const ids = ["a", "b", "c", "d", "e", "f", "g"];
const tbr = ids.map((id) => ({ id, title: `Title ${id}`, authors: [`Author ${id}`], coverUrl: null, fits: [] }));
const picked = (id: string): PickedBook => ({
  id,
  title: `Title ${id}`,
  authors: [],
  coverUrl: null,
  formats: [],
  genre: null,
  trope: null,
  pageCount: null,
  audioMinutes: null,
});
const button = (name: string) => screen.getByRole("button", { name });
const shown = (name: string) => button(name).querySelector("svg")?.textContent;
const click = (name: string) => userEvent.click(button(name));
const onDie = () =>
  within(screen.getByRole("region", { name: "Books on the die" }))
    .getAllByRole("group")
    .map((slide) => slide.getAttribute("aria-label"));
const choose = async (...chosen: string[]) => {
  await userEvent.click(screen.getByRole("button", { name: /the books$/ }));
  for (const id of chosen) await userEvent.click(await screen.findByRole("checkbox", { name: new RegExp(`Title ${id}`) }));
  await click("Put them on the die");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
};
const still = (matches: boolean) => vi.stubGlobal("matchMedia", () => ({ matches }));

// jsdom has none.
const scrollIntoView = vi.fn();
Element.prototype.scrollIntoView = scrollIntoView;

beforeEach(() => {
  vi.clearAllMocks();
  still(true);
  vi.mocked(loadDiceBooks).mockResolvedValue({ books: tbr });
  vi.mocked(rollDice).mockResolvedValue({ book: picked("a"), rolls: [2] });
  vi.mocked(changeBookStatus).mockResolvedValue({});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Dice", () => {
  it("asks for the books first, with no die to choose", async () => {
    render(<Dice count={7} />);
    expect(screen.getAllByRole("button")).toEqual([button("Choose the books")]);
    await expectAccessible();
  });

  it("numbers the books in the order they were ticked", async () => {
    render(<Dice count={7} />);
    await click("Choose the books");
    for (const id of ["c", "a", "b", "d"]) await userEvent.click(await screen.findByRole("checkbox", { name: new RegExp(`Title ${id}`) }));
    expect(screen.getByText(/4 of 20 chosen/)).toBeTruthy();
    await expectAccessible();
    await click("Put them on the die");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onDie()).toEqual(["c", "a", "b", "d"].map((id, i) => `${i + 1}, Title ${id}`));
    await expectAccessible();
  });

  it("needs two books, and changes the die to fit how many there are", async () => {
    render(<Dice count={7} />);
    await choose("a");
    expect(screen.getByText("1 chosen. You need at least 2.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Roll the die" })).toBeNull();
    await choose("b");
    expect(shown("Roll the die")).toBe("4");
    await choose("c", "d", "e");
    expect(shown("Roll the die")).toBe("6");
  });

  describe("for a challenge", () => {
    const square = (id: string, name: string, page: number) => ({ id, name, page, year: 2027, asks: "E" });
    const [alphabet, bingo, genre] = [square("c1", "Alphabet", 2), square("c2", "Bingo", 3), square("c3", "Genre", 4)];
    const fitting = (fits: Record<string, (typeof alphabet)[]>) => tbr.map((book) => ({ ...book, fits: fits[book.id] ?? [] }));
    const openTab = async () => {
      await userEvent.click(screen.getByRole("button", { name: /the books$/ }));
      await userEvent.click(await screen.findByRole("tab", { name: "For a challenge" }));
    };
    const putOnDie = async () => {
      await click("Put them on the die");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    };
    const titles = () => onDie().map((label) => label?.replace(/^\d+, /, "")).toSorted();

    it("puts the chosen one's books on the die, in place of those there", async () => {
      vi.mocked(loadDiceBooks).mockResolvedValue({ books: fitting({ b: [alphabet], c: [alphabet, bingo], d: [bingo], e: [genre] }) });
      render(<Dice count={7} />);
      await choose("a", "b");
      await openTab();
      expect(screen.getAllByRole("radio").map((radio) => [radio.getAttribute("aria-checked"), radio.getAttribute("aria-disabled")])).toEqual([["true", null], ["false", null], ["false", "true"]]);
      expect(screen.getByText("1 book, too few to roll")).toBeTruthy();
      expect(screen.queryByRole("checkbox")).toBeNull();
      await expectAccessible();
      await userEvent.click(screen.getByRole("radio", { name: /^Bingo/ }));
      await putOnDie();
      expect(titles()).toEqual(["Title c", "Title d"]);
      await openTab();
      await putOnDie();
      expect(titles()).toEqual(["Title b", "Title c"]);
    });

    it("has none ticked when opened again, until the reader ticks some", async () => {
      vi.mocked(loadDiceBooks).mockResolvedValue({ books: fitting({ b: [bingo], c: [bingo] }) });
      const ticked = async () => (await screen.findAllByRole("checkbox")).filter((box) => box.getAttribute("aria-checked") === "true").length;
      render(<Dice count={7} />);
      await openTab();
      await putOnDie();
      await click("Change the books");
      expect(await ticked()).toBe(0);
      expect(screen.getByText("0 of 20 chosen.")).toBeTruthy();
      await click("Cancel");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(titles()).toEqual(["Title b", "Title c"]);
      await choose("a", "d");
      expect(titles()).toEqual(["Title a", "Title d"]);
      await click("Change the books");
      expect(await ticked()).toBe(2);
    });

    it("puts 20 of them at most, each once", async () => {
      vi.mocked(loadDiceBooks).mockResolvedValue({ books: Array.from({ length: 30 }, (_, i) => ({ ...tbr[0], id: `m${i}`, title: `Many ${i}`, fits: [bingo] })) });
      render(<Dice count={30} />);
      await openTab();
      expect(screen.getByText("30 books")).toBeTruthy();
      await putOnDie();
      expect(new Set(titles()).size).toBe(20);
      expect(shown("Roll the die")).toBe("20");
    });

    it("keeps the ticked ones when the tab is only looked at", async () => {
      vi.mocked(loadDiceBooks).mockResolvedValue({ books: fitting({ b: [bingo], c: [bingo] }) });
      render(<Dice count={7} />);
      await choose("a", "d");
      await openTab();
      await userEvent.click(screen.getByRole("tab", { name: "Whole TBR" }));
      await putOnDie();
      expect(titles()).toEqual(["Title a", "Title d"]);
    });

    it("has no tabs when none has two books", async () => {
      vi.mocked(loadDiceBooks).mockResolvedValue({ books: fitting({ b: [bingo] }) });
      render(<Dice count={7} />);
      await click("Choose the books");
      await screen.findAllByRole("checkbox");
      expect(screen.queryByRole("tab")).toBeNull();
    });
  });

  it("takes 20 books at most", async () => {
    const many = Array.from({ length: 21 }, (_, i) => ({ ...tbr[0], id: `m${i}`, title: `Many ${i}` }));
    vi.mocked(loadDiceBooks).mockResolvedValue({ books: many });
    render(<Dice count={21} />);
    await click("Choose the books");
    const boxes = await screen.findAllByRole("checkbox");
    for (const box of boxes.slice(0, 20)) fireEvent.click(box);
    expect(screen.getByText(/20 of 20 chosen/)).toBeTruthy();
    expect(boxes[20].getAttribute("aria-disabled")).toBe("true");
  });

  it("changes nothing when the dialog is cancelled", async () => {
    render(<Dice count={7} />);
    await choose("a", "b");
    await click("Change the books");
    await userEvent.click(await screen.findByRole("checkbox", { name: /Title a/ }));
    await click("Cancel");
    expect(onDie()).toHaveLength(2);
  });

  it("says when the TBR couldn't be loaded", async () => {
    vi.mocked(loadDiceBooks).mockRejectedValue(new Error("offline"));
    render(<Dice count={7} />);
    await click("Choose the books");
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't be loaded");
  });

  it("shows the result at once with reduced motion", async () => {
    render(<Dice count={7} />);
    await choose("b", "a");
    expect(screen.getByText("Tap the die to roll it.")).toBeTruthy();
    // The die, then the result, both of which can be below a phone's screen.
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    await click("Roll the die");
    expect(rollDice).toHaveBeenCalledWith(["b", "a"]);
    expect((await screen.findByRole("link", { name: "Title a" })).getAttribute("href")).toBe("/books/a");
    expect(document.activeElement).toBe(button("Roll again"));
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: "center", behavior: "auto" });
    await expectAccessible();
  });

  it("tumbles, stops on an empty number and rolls again before showing the book", async () => {
    still(false);
    vi.mocked(rollDice).mockResolvedValue({ book: picked("a"), rolls: [4, 1] });
    render(<Dice count={7} />);
    await choose("a", "b");
    vi.useFakeTimers();
    const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
    fireEvent.click(button("Roll the die"));
    await pass(100);
    expect(screen.getByText("Rolling...")).toBeTruthy();
    // Nothing else can be started meanwhile.
    fireEvent.click(button("Roll the die"));
    expect(rollDice).toHaveBeenCalledTimes(1);
    await pass(1200);
    expect(screen.getByText("No book there, so it rolls again.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Title a" })).toBeNull();
    await pass(1100);
    expect(screen.getByText("Rolling...")).toBeTruthy();
    await pass(1300);
    expect(shown("Roll again")).toBe("1");
    expect(screen.getByRole("link", { name: "Title a" })).toBeTruthy();
  });

  it("stops the die when the roll fails", async () => {
    still(false);
    vi.mocked(rollDice).mockRejectedValueOnce(new Error("offline"));
    render(<Dice count={7} />);
    await choose("a", "b");
    await click("Roll the die");
    expect((await screen.findByRole("alert")).textContent).toContain("Try again");
    expect(screen.queryByText("Rolling...")).toBeNull();
    vi.mocked(rollDice).mockResolvedValueOnce({ error: "Choose the books again." });
    await click("Roll the die");
    expect(await screen.findByText("Choose the books again.")).toBeTruthy();
    expect(screen.queryByText("Rolling...")).toBeNull();
  });

  it("takes a book being read off the die", async () => {
    render(<Dice count={2} />);
    await choose("b", "a");
    await click("Roll the die");
    await screen.findByRole("link", { name: "Title a" });
    await click("Start reading");
    expect(changeBookStatus).toHaveBeenCalledWith("a", "READING");
    expect(document.activeElement).toBe(await screen.findByText(/is on your Reading list now/));
    expect(onDie()).toEqual(["1, Title b"]);
  });

  it("clears the last roll when the books change", async () => {
    render(<Dice count={7} />);
    await choose("b", "a");
    await click("Roll the die");
    await screen.findByRole("link", { name: "Title a" });
    await choose("c");
    expect(shown("Roll the die")).toBe("4");
    expect(screen.queryByRole("link", { name: "Title a" })).toBeNull();
  });

  it("says what it needs with fewer than two books on the TBR", () => {
    render(<Dice count={1} />);
    expect(screen.getByText(/at least 2 books on your TBR/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
