import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Librarian } from "@/components/pages/librarian";
import { requireUser } from "@/server/auth/auth.guard";
import { hasSquaresToFill } from "@/server/challenges/challenge.service";
import { pickAnyBook } from "@/server/librarian/librarian.controller";
import { getTbrTraits } from "@/server/librarian/librarian.service";
import { changeBookStatus } from "@/server/library/library.controller";
import type { PickedBook } from "@/types/librarian.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/challenges/challenge.service", () => ({ hasSquaresToFill: vi.fn() }));
vi.mock("@/server/librarian/librarian.service", () => ({ getTbrTraits: vi.fn() }));
vi.mock("@/server/librarian/librarian.controller", () => ({ pickAnyBook: vi.fn(), pickByAnswers: vi.fn() }));
vi.mock("@/server/library/library.controller", () => ({ changeBookStatus: vi.fn() }));
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
const shelves = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("@/hooks/use-books-context", () => ({ useBooksContext: () => shelves }));

const book = (id: string, fields: Partial<PickedBook> = {}): PickedBook => ({
  id,
  title: `Title ${id}`,
  authors: ["Jane Austen"],
  coverUrl: null,
  formats: ["EBOOK"],
  genre: "Romance",
  trope: "Slow Burn",
  pageCount: null,
  audioMinutes: null,
  lengthCategory: "MEDIUM",
  ...fields,
});
const show = async (count = 206) => {
  // All alike, so there's nothing to ask.
  const traits = { mood: [], genre: [], trope: [], length: [], format: [], series: [] };
  vi.mocked(getTbrTraits).mockResolvedValue(Array.from({ length: count }, () => traits));
  return render(await Librarian());
};
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const facts = () => screen.getAllByRole("definition").map((fact) => fact.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(hasSquaresToFill).mockResolvedValue(false);
  vi.mocked(pickAnyBook).mockResolvedValue({ book: book("a"), startedOver: false });
  vi.mocked(changeBookStatus).mockResolvedValue({});
});

describe("Librarian", () => {
  it("offers a random pick from the reader's TBR", async () => {
    await show();
    expect(screen.getByRole("heading", { level: 1, name: "Librarian" })).toBeTruthy();
    expect(getTbrTraits).toHaveBeenCalledWith("user-1");
    const section = within(screen.getByRole("region", { name: "Any book" }));
    expect(section.getByText(/Get a random book from your TBR/)).toBeTruthy();
    expect(section.getAllByRole("button").map((button) => button.textContent?.trim())).toEqual(["Pick a book"]);
    await expectAccessible();
  });

  it("shows the book picked, and keeps the focus to pick another", async () => {
    await show(1);
    await click("Pick a book");
    expect(pickAnyBook).toHaveBeenCalledWith([], false);
    expect((await screen.findByRole("link", { name: "Title a" })).getAttribute("href")).toBe("/books/a");
    expect(facts()).toEqual(["Romance", "Slow Burn", "Medium", "eBook"].map((text) => expect.stringMatching(new RegExp(text, "i"))));
    expect(within(screen.getByRole("region", { name: "Any book" })).getByRole("status").textContent).toContain("Picked Title a.");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Pick another" }));
    await expectAccessible();
  });

  it("leaves out what isn't known, and gives every length it has", async () => {
    vi.mocked(pickAnyBook)
      .mockResolvedValueOnce({ book: book("a", { authors: [], genre: null, trope: null, formats: [], lengthCategory: undefined }) })
      .mockResolvedValueOnce({ book: book("b", { genre: null, trope: null, formats: [], pageCount: 320, audioMinutes: 90 }) });
    await show();
    await click("Pick a book");
    await screen.findByText("Title a");
    expect(screen.queryAllByRole("definition")).toHaveLength(0);
    await click("Pick another");
    await screen.findByText("Title b");
    expect(facts()[0]).toMatch(/^Medium, 320 pages, 1/);
  });

  it("doesn't repeat books in the same visit, and says when it starts over", async () => {
    await show();
    await click("Pick a book");
    await screen.findByText("Title a");
    vi.mocked(pickAnyBook).mockResolvedValue({ book: book("b"), startedOver: false });
    await click("Pick another");
    expect(pickAnyBook).toHaveBeenLastCalledWith(["a"], false);
    await screen.findByText("Title b");
    vi.mocked(pickAnyBook).mockResolvedValue({ book: book("a"), startedOver: true });
    await click("Pick another");
    expect(pickAnyBook).toHaveBeenLastCalledWith(["a", "b"], false);
    expect(await screen.findByText(/it started over/)).toBeTruthy();
    vi.mocked(pickAnyBook).mockResolvedValue({ book: book("b"), startedOver: false });
    await click("Pick another");
    expect(pickAnyBook).toHaveBeenLastCalledWith(["a"], false);
    await waitFor(() => expect(screen.queryByText(/it started over/)).toBeNull());
  });

  it("starts reading the book, then moves the focus to the note", async () => {
    await show();
    await click("Pick a book");
    await screen.findByText("Title a");
    await click("Start reading");
    expect(changeBookStatus).toHaveBeenCalledWith("a", "READING");
    const note = await screen.findByText(/is on your Reading list now/);
    expect(document.activeElement).toBe(note);
    expect(screen.queryByRole("button", { name: "Start reading" })).toBeNull();
    expect(router.refresh).toHaveBeenCalled();
    expect(shelves.refresh).toHaveBeenCalled();
    await expectAccessible();
    vi.mocked(pickAnyBook).mockResolvedValue({ book: book("b") });
    await click("Pick another");
    await screen.findByText("Title b");
    expect(screen.queryByText(/is on your Reading list now/)).toBeNull();
  });

  it("keeps the book when it couldn't be moved", async () => {
    vi.mocked(changeBookStatus).mockRejectedValue(new Error("offline"));
    await show();
    await click("Pick a book");
    await screen.findByText("Title a");
    await click("Start reading");
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't be moved");
    expect(screen.getByText("Title a")).toBeTruthy();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("says when no book could be picked, until one is", async () => {
    vi.mocked(pickAnyBook).mockRejectedValueOnce(new Error("offline"));
    await show();
    await click("Pick a book");
    expect((await screen.findByRole("alert")).textContent).toContain("Try again");
    await click("Pick a book");
    await screen.findByText("Title a");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("picks for the reader's challenges until they turn it off", async () => {
    vi.mocked(hasSquaresToFill).mockResolvedValue(true);
    const fits = [
      { id: "c1", name: "Alphabet", page: 2, year: 2027, asks: "E" },
      { id: "c2", name: "Bingo", page: 3, year: 2027, asks: "Under 200 pages" },
    ];
    vi.mocked(pickAnyBook).mockResolvedValueOnce({ book: book("a"), fits });
    await show();
    expect(hasSquaresToFill).toHaveBeenCalledWith("user-1");
    const choice = screen.getByRole("switch", { name: "For my challenges" });
    expect(choice.getAttribute("aria-checked")).toBe("true");
    await click("Pick a book");
    expect(pickAnyBook).toHaveBeenLastCalledWith([], true);
    const reasons = within(await screen.findByRole("list", { name: "Challenges it fits" }));
    expect(reasons.getAllByRole("listitem").map(({ textContent }) => textContent)).toEqual(["Fits “E” in Alphabet", "Fits “Under 200 pages” in Bingo"]);
    expect(reasons.getByRole("link", { name: "Bingo" }).getAttribute("href")).toBe("/journal/2027/challenges/3");
    await expectAccessible();
    await userEvent.click(choice);
    vi.mocked(pickAnyBook).mockResolvedValueOnce({ book: book("b") });
    await click("Pick another");
    expect(pickAnyBook).toHaveBeenLastCalledWith(["a"], false);
    await screen.findByText("Title b");
    expect(screen.queryByRole("list", { name: "Challenges it fits" })).toBeNull();
  });

  it("names a challenge with no link when the journal doesn't have them", async () => {
    vi.mocked(pickAnyBook).mockResolvedValue({ book: book("a"), fits: [{ id: "c1", name: "Alphabet", page: 2, year: 2027, asks: "E", isUnlinked: true }] });
    await show();
    await click("Pick a book");
    expect((await screen.findByRole("list", { name: "Challenges it fits" })).textContent).toBe("Fits “E” in Alphabet");
    expect(screen.queryByRole("link", { name: "Alphabet" })).toBeNull();
  });

  it("has no switch without a challenge to fill, or with an empty TBR", async () => {
    const { unmount } = await show();
    expect(screen.queryByRole("switch")).toBeNull();
    unmount();
    vi.mocked(hasSquaresToFill).mockResolvedValue(true);
    await show(0);
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("links to add a book when the TBR is empty", async () => {
    await show(0);
    expect(screen.getByRole("link", { name: "Add a book to it" }).getAttribute("href")).toBe("/books/new");
    expect(screen.queryByRole("button")).toBeNull();
    await expectAccessible();
  });

  it("refreshes when the TBR was emptied meanwhile", async () => {
    vi.mocked(pickAnyBook).mockResolvedValue({});
    await show();
    await click("Pick a book");
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
  });
});
