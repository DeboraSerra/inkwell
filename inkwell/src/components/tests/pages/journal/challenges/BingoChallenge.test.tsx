import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BingoChallenge } from "@/components/pages/journal/challenges/bingo/BingoChallenge";
import { BINGO_SHAPES } from "@/lib/bingo-shapes";
import { bingoSquares, PROMPTS } from "@/server/challenges/bingo.rules";
import { CELEBRATION_MS } from "@/lib/goal-celebration";
import { changeSquareBook, loadSquareChoices, loadSuggestions, removeChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge } from "@/types/challenges.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/challenges/challenge.controller", () => ({ changeSquareBook: vi.fn(), loadSquareChoices: vi.fn(), loadSuggestions: vi.fn(), removeChallenge: vi.fn() }));

const bingo = (filled: number): Challenge => ({
  id: "c4",
  kind: "BINGO",
  look: "COVERS",
  genre: "",
  shape: "CAT",
  squares: bingoSquares(PROMPTS.slice(0, 24).map(({ asks }) => asks)).map((square, index) => ({
    ...square,
    read: index < filled ? { id: `r${index}`, bookId: `b${index}`, title: `Book ${index}`, coverUrl: null } : null,
  })),
  filled,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(loadSuggestions).mockResolvedValue({ suggestions: [] });
  vi.mocked(removeChallenge).mockResolvedValue({});
});

it.each([0, 1, 24])("shows its card with %i filled, and the middle free", async (filled) => {
  render(<BingoChallenge year={2026} challenge={bingo(filled)} />);
  expect(screen.getByText(`${filled} of 24 squares`)).toBeTruthy();
  const squares = screen.getAllByRole("listitem").map(({ textContent }) => textContent);
  expect(squares).toHaveLength(25);
  expect(squares[12]).toBe("Free");
  expect(squares[0]).toBe(filled ? "A romance: Book 0A romance" : "A romance: emptyA romance");
  expect(screen.getByRole("button", { name: filled ? "A romance: Book 0" : "A romance: empty" })).toBeTruthy();
  expect(screen.queryAllByRole("button", { name: /: Book \d+$/ })).toHaveLength(filled);
  await expectAccessible();
}, 10_000);

it("marks every filled square with the card's own shape", () => {
  const { container, rerender } = render(<BingoChallenge year={2026} challenge={bingo(3)} />);
  const drawn = () => [...container.querySelectorAll("li path")].map((path) => path.getAttribute("d"));
  expect(drawn()).toEqual(Array(4).fill(BINGO_SHAPES.CAT.path));
  rerender(<BingoChallenge year={2026} challenge={{ ...bingo(1), shape: "STAR" }} />);
  expect(drawn()).toEqual(Array(2).fill(BINGO_SHAPES.STAR.path));
});

it("is removed after asking", async () => {
  render(<BingoChallenge year={2026} challenge={bingo(0)} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove the bingo challenge" }));
  expect(removeChallenge).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
  await waitFor(() => expect(removeChallenge).toHaveBeenCalledExactlyOnceWith("c4"));
});

it("goes straight back to all the challenges", () => {
  render(<BingoChallenge year={2026} challenge={bingo(0)} />);
  expect(screen.getByRole("button", { name: "All challenges" }).getAttribute("href")).toBe("/journal/2026/challenges");
});

it("says a square's book, with its cover", async () => {
  render(<BingoChallenge year={2026} challenge={bingo(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "A romance: Book 0" }));
  const info = await screen.findByRole("dialog", { name: "Book 0" });
  expect(within(info).getByRole("link", { name: "Book 0" }).getAttribute("href")).toBe("/books/b0");
  expect(info.querySelectorAll("img")).toHaveLength(1);
  expect(loadSuggestions).not.toHaveBeenCalled();
});

it("suggests books for an empty one", async () => {
  vi.mocked(loadSuggestions).mockResolvedValueOnce({ suggestions: [{ id: "b9", title: "Emma", authors: ["Jane Austen"], coverUrl: null }] });
  render(<BingoChallenge year={2026} challenge={bingo(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "A classic: empty" }));
  const info = within(await screen.findByRole("dialog", { name: "No book for “A classic” yet" }));
  expect((await info.findByRole("link", { name: "Emma Jane Austen" })).getAttribute("href")).toBe("/books/b9");
  expect(loadSuggestions).toHaveBeenCalledExactlyOnceWith("c4", 5);
  await expectAccessible();
  fireEvent.click(screen.getByRole("button", { name: "A mystery: empty", hidden: true }));
  expect(await screen.findByText("Nothing in your TBR fits “A mystery”.")).toBeTruthy();
});

describe("changing a square's book", () => {
  const CHOICES = [{ id: "r8", title: "Emma", authors: ["Jane Austen"], coverUrl: null, isFitting: true }, { id: "r9", title: "Dune", authors: [], coverUrl: null, isFitting: false }];
  const open = async () => {
    fireEvent.click(screen.getByRole("button", { name: "A romance: Book 0" }));
    const info = within(await screen.findByRole("dialog", { name: "Book 0" }));
    fireEvent.click(info.getByRole("button", { name: "Change book" }));
    return info;
  };

  beforeEach(() => {
    vi.mocked(loadSquareChoices).mockResolvedValue({ choices: CHOICES });
    vi.mocked(changeSquareBook).mockResolvedValue({});
  });

  it("asks which one, then closes", async () => {
    render(<BingoChallenge year={2026} challenge={bingo(1)} />);
    const info = await open();
    expect(await info.findAllByRole("radio")).toHaveLength(3);
    expect(info.getByText("You can change this square only once.")).toBeTruthy();
    await expectAccessible();
    fireEvent.click(info.getByRole("button", { name: "Change" }));
    expect(changeSquareBook).not.toHaveBeenCalled();
    fireEvent.click(info.getByRole("radio", { name: "Emma Jane Austen" }));
    fireEvent.click(info.getByRole("button", { name: "Change" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(loadSquareChoices).toHaveBeenCalledExactlyOnceWith("c4", 1);
    expect(changeSquareBook).toHaveBeenCalledExactlyOnceWith("c4", 1, "r8");
  });

  it("has the books that fit first, apart from the others, and says when none do", async () => {
    render(<BingoChallenge year={2026} challenge={bingo(1)} />);
    const info = await open();
    expect(within(await info.findByRole("group", { name: "Fit this prompt" })).getAllByRole("radio")).toEqual([info.getAllByRole("radio")[0]]);
    expect(within(info.getByRole("group", { name: "Others you finished" })).getByRole("radio", { name: "Dune" })).toBeTruthy();
    cleanup();
    vi.mocked(loadSquareChoices).mockResolvedValue({ choices: CHOICES.slice(1) });
    render(<BingoChallenge year={2026} challenge={bingo(1)} />);
    expect(await (await open()).findByText("No other book seems to fit.")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Fit this prompt" })).toBeNull();
  });

  it("can leave it empty", async () => {
    render(<BingoChallenge year={2026} challenge={bingo(1)} />);
    const info = await open();
    fireEvent.click(await info.findByRole("radio", { name: "Leave it empty until a new read fits" }));
    fireEvent.click(info.getByRole("button", { name: "Change" }));
    await waitFor(() => expect(changeSquareBook).toHaveBeenCalledExactlyOnceWith("c4", 1, null));
  });

  it("stays open when it can't be changed, and can look again", async () => {
    vi.mocked(loadSquareChoices).mockRejectedValueOnce(new Error("offline"));
    vi.mocked(changeSquareBook).mockResolvedValue({ error: "No." });
    render(<BingoChallenge year={2026} challenge={bingo(1)} />);
    const info = await open();
    expect((await info.findByRole("alert")).textContent).toContain("couldn't be read");
    fireEvent.click(await info.findByRole("button", { name: "Change book" }));
    fireEvent.click(await info.findByRole("radio", { name: "Dune" }));
    fireEvent.click(info.getByRole("button", { name: "Change" }));
    await waitFor(() => expect(info.getByRole("button", { name: "Change" }).getAttribute("aria-disabled")).toBe("false"));
    expect(info.getByRole("radio", { name: "Dune" })).toBeTruthy();
  });

  const openEmpty = async () => {
    fireEvent.click(screen.getByRole("button", { name: "A classic: empty" }));
    const info = within(await screen.findByRole("dialog", { name: "No book for “A classic” yet" }));
    expect(info.getByRole("tab", { name: "Suggestions" }).getAttribute("aria-selected")).toBe("true");
    expect(loadSquareChoices).not.toHaveBeenCalled();
    fireEvent.click(info.getByRole("tab", { name: "Finished" }));
    return info;
  };

  it("adds a finished book to an empty square, after the suggestions", async () => {
    vi.mocked(loadSquareChoices).mockResolvedValue({ choices: CHOICES.slice(1) });
    render(<BingoChallenge year={2026} challenge={bingo(1)} />);
    const info = await openEmpty();
    expect(await info.findAllByRole("radio")).toHaveLength(1);
    expect(info.getByText("You can add a book only once, and can't change it after.")).toBeTruthy();
    await expectAccessible();
    fireEvent.click(info.getByRole("radio", { name: "Dune" }));
    fireEvent.click(info.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(changeSquareBook).toHaveBeenCalledExactlyOnceWith("c4", 5, "r9");
  });

  it.each([
    [{ choices: [] }, "No finished book left to add. The others are on your bingo cards."],
    [{ error: "Changed." }, "Changed."],
  ])("says why no finished book can be added", async (result, message) => {
    vi.mocked(loadSquareChoices).mockResolvedValue(result);
    render(<BingoChallenge year={2026} challenge={bingo(1)} />);
    expect(await (await openEmpty()).findByText(message)).toBeTruthy();
  });

  it("isn't offered again, even once emptied", async () => {
    const card = bingo(1);
    render(<BingoChallenge year={2026} challenge={{ ...card, squares: card.squares.map((square) => ({ ...square, isChanged: square.place === 1 || square.asks === "A classic" })) }} />);
    fireEvent.click(screen.getByRole("button", { name: "A romance: Book 0" }));
    await screen.findByRole("dialog", { name: "Book 0" });
    expect(screen.queryByRole("button", { name: "Change book" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "A classic: empty", hidden: true }));
    await screen.findByRole("dialog", { name: "No book for “A classic” yet" });
    expect(screen.queryByRole("button", { name: "Change book" })).toBeNull();
    expect(screen.queryByRole("tab")).toBeNull();
  });
});

describe("its lines", () => {
  const page = (filled: number, state: "shown" | "sizer" = "shown") => (
    <PageStateProvider state={state}>
      <BingoChallenge year={2026} challenge={bingo(filled)} />
    </PageStateProvider>
  );
  const drawn = (container: HTMLElement) => [...container.querySelectorAll("[data-line]")].map((line) => line.getAttribute("data-line"));
  const phase = (container: HTMLElement) => container.querySelector("[data-celebration]")?.getAttribute("data-celebration");
  const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => void vi.useRealTimers());

  it("are drawn over the card, and said in words", async () => {
    const { container } = render(page(4));
    expect(drawn(container)).toEqual([]);
    expect(screen.queryByText(/^Lines made/)).toBeNull();
    cleanup();
    expect(drawn(render(page(10)).container)).toEqual(["row-1", "row-2"]);
    expect(screen.getByText("Lines made: row 1 and row 2.")).toBeTruthy();
  });

  it("end in confetti each time the page opens", () => {
    for (let time = 0; time < 2; time++) {
      const { container } = render(page(10));
      pass(0);
      expect(phase(container)).toBe("playing");
      expect(container.querySelector("canvas")).toBeTruthy();
      expect(screen.getByRole("status").textContent).toBe("Bingo! You made row 1 and row 2.");
      pass(CELEBRATION_MS);
      expect(phase(container)).toBe("done");
      expect(container.querySelector("canvas")).toBeNull();
      cleanup();
    }
    expect(phase(render(page(4)).container)).toBe("done");
  });

  it("wait for their page to open", () => {
    const { container, rerender } = render(page(5, "sizer"));
    pass(CELEBRATION_MS);
    expect(container.querySelector("canvas")).toBeNull();
    rerender(page(5));
    pass(0);
    expect(phase(container)).toBe("playing");
  });

  it("celebrate only what was just finished, while the page is open", () => {
    const { container, rerender } = render(page(4));
    expect(phase(container)).toBe("done");
    const finish = (filled: number, said: string) => {
      rerender(page(filled));
      pass(0);
      expect(phase(container)).toBe("playing");
      expect(container.querySelector("canvas")).toBeTruthy();
      expect(screen.getByRole("status").textContent).toBe(said);
    };
    finish(5, "Bingo! You made row 1.");
    pass(CELEBRATION_MS);
    expect(phase(container)).toBe("done");
    // Not for a book that finishes nothing.
    rerender(page(9));
    pass(0);
    expect(phase(container)).toBe("done");
    finish(10, "Bingo! You made row 2.");
    // Another while it plays starts its time over.
    pass(CELEBRATION_MS - 100);
    finish(14, "Bingo! You made row 3.");
    pass(CELEBRATION_MS - 100);
    expect(phase(container)).toBe("playing");
    pass(100);
    expect(phase(container)).toBe("done");
    rerender(page(23));
    pass(CELEBRATION_MS);
    finish(24, "The whole card is full!");
    pass(CELEBRATION_MS);
    // Nor for a line lost.
    rerender(page(23));
    pass(0);
    expect(phase(container)).toBe("done");
    // All of them again once the page is left and opened.
    rerender(page(10));
    rerender(page(14));
    pass(CELEBRATION_MS);
    rerender(page(14, "sizer"));
    pass(0);
    finish(14, "Bingo! You made row 1, row 2, and row 3.");
  });

  it("aren't drawn on a full card, which ends in fireworks each time it opens", () => {
    for (let time = 0; time < 2; time++) {
      const { container } = render(page(24));
      pass(0);
      expect(drawn(container)).toEqual([]);
      expect(phase(container)).toBe("playing");
      expect(screen.getByRole("status").textContent).toBe("The whole card is full!");
      pass(CELEBRATION_MS);
      expect(phase(container)).toBe("done");
      cleanup();
    }
  });
});

it("only shows its books once the year is over", async () => {
  render(<BingoChallenge year={2025} challenge={bingo(1)} isPast />);
  expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "A romance: Book 0" }));
  const popup = await screen.findByRole("dialog", { name: "Book 0" });
  expect(within(popup).queryByRole("button", { name: "Change book" })).toBeNull();
  const [empty] = screen.getAllByRole("button", { name: /: empty$/, hidden: true });
  fireEvent.click(empty);
  const nothing = await screen.findByRole("dialog", { name: /^No book for .*”$/ });
  expect(within(nothing).queryByRole("tab")).toBeNull();
  expect(loadSuggestions).not.toHaveBeenCalled();
});
