import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { AlphabetChallenge } from "@/components/pages/journal/challenges/alphabet/AlphabetChallenge";
import {
  changeChallengeLook,
  loadSuggestions,
  removeChallenge,
} from "@/server/challenges/challenge.controller";
import type { Challenge } from "@/types/challenges.type";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/challenges/challenge.controller", () => ({
  changeChallengeLook: vi.fn(),
  loadSuggestions: vi.fn(),
  removeChallenge: vi.fn(),
}));

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const read = (title: string) => ({
  id: `read-${title}`,
  bookId: `book-${title}`,
  title,
  coverUrl: null,
});
const alphabet = (
  books: Record<string, string>,
  look: Challenge["look"] = "COVERS",
): Challenge => {
  const squares = LETTERS.map((asks, index) => ({
    place: index + 1,
    asks,
    read: books[asks] ? read(books[asks]) : null,
  }));
  return {
    id: "c1",
    kind: "ALPHABET",
    look,
    genre: "",
    squares,
    filled: squares.filter((square) => square.read).length,
  };
};
const every = Object.fromEntries(
  LETTERS.map((letter) => [letter, `${letter} book`]),
);
const letter = (name: RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.resetAllMocks();
  for (const action of [changeChallengeLook, removeChallenge])
    vi.mocked(action).mockResolvedValue({});
  vi.mocked(loadSuggestions).mockResolvedValue({ suggestions: [] });
});

describe.each(["COVERS", "TITLES"] as const)("the letters as %s", (look) => {
  it.each([
    [0, {}],
    [2, { D: "Dune", E: "Emma" }],
    [26, every],
  ])("say %i of 26", async (count, books) => {
    render(<AlphabetChallenge year={2026} challenge={alphabet(books, look)} />);
    expect(screen.getByText(`${count} of 26 letters`)).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(26);
    expect(
      screen.queryAllByRole("button", { name: /^[A-Z]: empty$/ }),
    ).toHaveLength(26 - count);
    // The title is written on a book with no cover.
    if (count === 2)
      expect(within(letter(/^D: Dune$/)).getByText("Dune")).toBeTruthy();
    await expectAccessible();
  });
});

it.each([
  ["COVERS", "false", "TITLES"],
  ["TITLES", "true", "COVERS"],
] as const)("switches from %s", async (look, isOn, next) => {
  render(<AlphabetChallenge year={2026} challenge={alphabet({}, look)} />);
  const titles = screen.getByRole("switch", { name: "Titles" });
  expect(titles.getAttribute("aria-checked")).toBe(isOn);
  fireEvent.click(titles);
  await waitFor(() =>
    expect(changeChallengeLook).toHaveBeenCalledExactlyOnceWith("c1", next),
  );
});

it.each([
  ["COVERS", "Covers", "Titles", "TITLES"],
  ["TITLES", "Titles", "Covers", "COVERS"],
] as const)("from %s, only the other word switches", async (look, shown, other, next) => {
  render(<AlphabetChallenge year={2026} challenge={alphabet({}, look)} />);
  fireEvent.click(screen.getByText(shown));
  expect(changeChallengeLook).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText(other));
  await waitFor(() =>
    expect(changeChallengeLook).toHaveBeenCalledExactlyOnceWith("c1", next),
  );
});

describe("a letter", () => {
  it("shows its book, with nothing to change it", async () => {
    render(<AlphabetChallenge year={2026} challenge={alphabet({ D: "Dune" })} />);
    fireEvent.click(letter(/^D: Dune$/));
    const info = within(await screen.findByRole("dialog", { name: "Dune" }));
    expect(info.getByRole("link", { name: "Dune" }).getAttribute("href")).toBe(
      "/books/book-Dune",
    );
    expect(info.queryByRole("button")).toBeNull();
    expect(loadSuggestions).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it.each([
    ["TITLES", 1],
    ["COVERS", 0],
  ] as const)("as %s, shows %i cover in its popup", async (look, covers) => {
    render(<AlphabetChallenge year={2026} challenge={alphabet({ D: "Dune" }, look)} />);
    fireEvent.click(letter(/^D: Dune$/));
    const info = await screen.findByRole("dialog", { name: "Dune" });
    expect(info.querySelectorAll("img")).toHaveLength(covers);
    expect(within(info).getByRole("link", { name: "Dune" })).toBeTruthy();
    await expectAccessible();
  });

  it("suggests books of the TBR when it's empty", async () => {
    vi.mocked(loadSuggestions).mockResolvedValue({
      suggestions: [
        {
          id: "b1",
          title: "Quicksilver",
          authors: ["Callie Hart"],
          coverUrl: null,
        },
        { id: "b2", title: "Queenie", authors: [], coverUrl: null },
      ],
    });
    render(<AlphabetChallenge year={2026} challenge={alphabet({})} />);
    fireEvent.click(letter(/^Q: empty$/));
    const info = within(
      await screen.findByRole("dialog", { name: "No book for Q yet" }),
    );
    expect(
      (
        await info.findByRole("link", { name: "Quicksilver Callie Hart" })
      ).getAttribute("href"),
    ).toBe("/books/b1");
    expect(info.getAllByRole("listitem")).toHaveLength(2);
    expect(loadSuggestions).toHaveBeenCalledExactlyOnceWith("c1", 17);
    await expectAccessible();
  });

  it("opens only on a click, not on hover", async () => {
    render(<AlphabetChallenge year={2026} challenge={alphabet({ D: "Dune" })} />);
    for (const one of [letter(/^D: Dune$/), letter(/^Q: empty$/)]) {
      fireEvent.pointerEnter(one, { pointerType: "mouse" });
      fireEvent.mouseEnter(one);
      fireEvent.mouseMove(one);
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(loadSuggestions).not.toHaveBeenCalled();
  });

  it("says when nothing in the TBR fits, or it couldn't be read", async () => {
    const { unmount } = render(<AlphabetChallenge year={2026} challenge={alphabet({})} />);
    fireEvent.click(letter(/^X: empty$/));
    expect(
      await screen.findByText("Nothing in your TBR starts with X."),
    ).toBeTruthy();
    unmount();
    vi.mocked(loadSuggestions).mockRejectedValue(new Error("offline"));
    render(<AlphabetChallenge year={2026} challenge={alphabet({})} />);
    fireEvent.click(letter(/^X: empty$/));
    expect(
      await screen.findByText("Your TBR couldn't be read. Try again."),
    ).toBeTruthy();
  });
});

it("ends in fireworks once every letter is filled, and only then", async () => {
  const page = (challenge: Challenge) => (
    <PageStateProvider state='shown'>
      <AlphabetChallenge year={2026} challenge={challenge} />
    </PageStateProvider>
  );
  const { container, rerender } = render(page(alphabet({ ...every, Z: "" })));
  expect(container.querySelector("canvas")).toBeNull();
  rerender(page(alphabet(every)));
  await waitFor(() =>
    expect(container.querySelector("[data-celebration=playing]")).toBeTruthy(),
  );
  expect(container.querySelector("canvas")).toBeTruthy();
});

it("is removed once confirmed", async () => {
  render(<AlphabetChallenge year={2026} challenge={alphabet({})} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Remove the alphabet challenge" }),
  );
  const dialog = within(
    await screen.findByRole("alertdialog", {
      name: "Remove the alphabet challenge?",
    }),
  );
  expect(removeChallenge).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole("button", { name: "Remove" }));
  await waitFor(() => expect(removeChallenge).toHaveBeenCalledWith("c1"));
});

it("goes straight back to all the challenges", () => {
  render(<AlphabetChallenge year={2026} challenge={alphabet({})} />);
  expect(screen.getByRole("button", { name: "All challenges" }).getAttribute("href")).toBe("/journal/2026/challenges");
});
