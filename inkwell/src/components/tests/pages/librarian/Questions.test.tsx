import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Questions } from "@/components/pages/librarian/Questions";
import { pickByAnswers } from "@/server/librarian/librarian.controller";
import { changeBookStatus } from "@/server/library/library.controller";
import type { BookTraits, PickedBook } from "@/types/librarian.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/librarian/librarian.controller", () => ({ pickByAnswers: vi.fn() }));
vi.mock("@/server/library/library.controller", () => ({ changeBookStatus: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/hooks/use-books-context", () => ({ useBooksContext: () => ({ refresh: vi.fn() }) }));

const traits = (fields: Partial<BookTraits>): BookTraits => ({
  mood: [],
  genre: [],
  trope: [],
  length: [],
  format: ["AUDIO"],
  series: [],
  ...fields,
});
const books = [
  traits({ mood: ["DARK"], series: ["STANDALONE"], genre: ["Romance"], trope: ["First Love"], length: ["FAST"] }),
  traits({ mood: ["DARK"], series: ["STANDALONE"], genre: ["Romance"], trope: ["First Love"], length: ["FAST"] }),
  traits({ mood: ["DARK"], series: ["STANDALONE"], genre: ["Romance"], trope: ["First Love"], length: ["LONG"] }),
  traits({ mood: ["DARK"], series: ["STANDALONE"], genre: ["Romance"], trope: ["Love Triangle"] }),
  traits({ mood: ["DARK"], series: ["STANDALONE"], genre: ["Mystery"], trope: ["The Quest"] }),
  traits({ mood: ["DARK"], series: ["SERIES"] }),
  traits({ mood: ["COZY"], series: ["SERIES"], genre: ["Romance"], trope: ["First Love"] }),
  traits({ mood: ["COZY"], series: ["STANDALONE"], genre: ["Fantasy"], trope: ["The Quest"], format: ["EBOOK"] }),
];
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
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const question = () => screen.getByRole("heading", { level: 3 }).textContent;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(pickByAnswers).mockResolvedValue({ book: picked("a"), startedOver: false, missed: [] });
  vi.mocked(changeBookStatus).mockResolvedValue({});
});

describe("Questions", () => {
  it("asks one at a time, then picks by the answers", async () => {
    render(<Questions books={books} forChallenges={false} />);
    expect(document.activeElement).toBe(document.body);
    expect(screen.getByText("Question 1, 8 books to choose from")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.getAllByRole("button").at(-1)?.textContent).toBe("Any");
    expect(screen.getByRole("button", { name: "Any" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByRole("button", { name: "Pick a book now" })).toBeNull();
    await expectAccessible();
    await click("Audiobook");
    expect(question()).toBe("What are you in the mood for?");
    expect(screen.getByText("Question 2, 7 books to choose from")).toBeTruthy();
    await click("Dark or tense");
    expect(question()).toBe("A series or a standalone?");
    expect(screen.getByText("Question 3, 6 books to choose from")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 3 }));
    for (const name of ["A standalone", "Romance", "First Love", "Something fast"]) await click(name);
    const answers = { mood: "DARK", genre: "Romance", trope: "First Love", length: "FAST", format: "AUDIO", series: "STANDALONE" };
    expect(pickByAnswers).toHaveBeenCalledWith(answers, [], false);
    const summary = screen.getByText("You asked for: Audiobook, Dark or tense, A standalone, Romance, First Love, Something fast.");
    expect(document.activeElement).toBe(summary);
    expect(await screen.findByText("Title a")).toBeTruthy();
    expect(screen.queryByText(/closest match/)).toBeNull();
    expect(screen.getByText("2 books match.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pick another" }).hasAttribute("disabled")).toBe(false);
    await expectAccessible();
  });

  it("says there's one match, with no other to pick, even when it was seen before", async () => {
    vi.mocked(pickByAnswers).mockResolvedValue({ book: picked("a"), startedOver: true, missed: [] });
    render(<Questions books={books} forChallenges={false} />);
    for (const name of ["Audiobook", "Cozy"]) await click(name);
    expect(await screen.findByText("1 book matches.")).toBeTruthy();
    expect(screen.queryByText(/it started over/)).toBeNull();
    expect(screen.getByRole("button", { name: "Pick another" }).hasAttribute("disabled")).toBe(true);
    await expectAccessible();
    await click("Start again");
    expect(question()).toBe("How do you want to read it?");
  });

  it("can try again when its only match couldn't be picked", async () => {
    vi.mocked(pickByAnswers).mockRejectedValueOnce(new Error("offline"));
    render(<Questions books={books} forChallenges={false} />);
    for (const name of ["Audiobook", "Cozy"]) await click(name);
    await screen.findByRole("alert");
    await click("Pick a book");
    expect(await screen.findByText("Title a")).toBeTruthy();
  });

  it("offers only what the earlier answers leave, and stops when one book is left", async () => {
    render(<Questions books={books} forChallenges={false} />);
    await click("Any");
    await click("Cozy");
    await click("Any");
    expect(screen.queryByRole("button", { name: "Mystery" })).toBeNull();
    await click("Back");
    expect(screen.getByRole("button", { name: "Any" }).getAttribute("aria-pressed")).toBe("true");
    await click("Part of a series");
    expect(pickByAnswers).toHaveBeenCalledWith({ mood: "COZY", series: "SERIES" }, [], false);
  });

  it("keeps the later answers when going back, unless an earlier one changes", async () => {
    render(<Questions books={books} forChallenges={false} />);
    for (const name of ["Any", "Dark or tense", "A standalone", "Romance", "Back", "Back"]) await click(name);
    expect(screen.getByRole("button", { name: "A standalone" }).getAttribute("aria-pressed")).toBe("true");
    await click("A standalone");
    expect(screen.getByRole("button", { name: "Romance" }).getAttribute("aria-pressed")).toBe("true");
    for (const name of ["Back", "Back", "Any"]) await click(name);
    // Changing an earlier answer dropped the others.
    expect(screen.queryByRole("button", { name: "Pick a book now" })).toBeNull();
    for (let left = 0; left < 4; left++) await click("Any");
    expect(pickByAnswers).toHaveBeenCalledWith({}, [], false);
    expect(screen.getByText(/said any to every question/)).toBeTruthy();
  });

  it("can pick before the last question", async () => {
    render(<Questions books={books} forChallenges={false} />);
    await click("Any");
    await click("Cozy");
    await click("Pick a book now");
    expect(pickByAnswers).toHaveBeenCalledWith({ mood: "COZY" }, [], false);
    expect(await screen.findByText("Title a")).toBeTruthy();
  });

  it("says what the closest book doesn't match, and picks another", async () => {
    vi.mocked(pickByAnswers).mockResolvedValue({ book: picked("a"), missed: ["mood"] });
    render(<Questions books={books} forChallenges={false} />);
    await click("Any");
    await click("Cozy");
    await click("Pick a book now");
    expect(await screen.findByText("This is the closest match. It doesn't match: Cozy.")).toBeTruthy();
    vi.mocked(pickByAnswers).mockResolvedValue({ book: picked("b"), startedOver: true, missed: [] });
    await click("Pick another");
    expect(pickByAnswers).toHaveBeenLastCalledWith({ mood: "COZY" }, ["a"], false);
    expect(await screen.findByText("Title b")).toBeTruthy();
    expect(screen.getByText(/every match, so it started over/)).toBeTruthy();
    expect(screen.queryByText(/closest match/)).toBeNull();
  });

  it("starts again from the first question, still not repeating books", async () => {
    render(<Questions books={books} forChallenges={false} />);
    await click("Any");
    await click("Cozy");
    await click("Pick a book now");
    await screen.findByText("Title a");
    await click("Start again");
    expect(question()).toBe("How do you want to read it?");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 3 }));
    expect(screen.getByRole("button", { name: "Any" }).getAttribute("aria-pressed")).toBe("false");
    await click("Any");
    await click("Dark or tense");
    await click("Pick a book now");
    expect(pickByAnswers).toHaveBeenLastCalledWith({ mood: "DARK" }, ["a"], false);
  });

  it("starts reading the book", async () => {
    render(<Questions books={books} forChallenges={false} />);
    await click("Any");
    await click("Cozy");
    await click("Pick a book now");
    await screen.findByText("Title a");
    await click("Start reading");
    expect(changeBookStatus).toHaveBeenCalledWith("a", "READING");
    expect(document.activeElement).toBe(await screen.findByText(/is on your Reading list now/));
  });

  it("says when no book could be picked", async () => {
    vi.mocked(pickByAnswers).mockRejectedValue(new Error("offline"));
    render(<Questions books={books} forChallenges={false} />);
    await click("Any");
    await click("Cozy");
    await click("Pick a book now");
    expect((await screen.findByRole("alert")).textContent).toContain("Try again");
    expect(screen.getByRole("button", { name: "Pick a book" })).toBeTruthy();
  });

  it("isn't there with nothing to ask", () => {
    const { container } = render(<Questions books={[]} forChallenges={false} />);
    expect(container.innerHTML).toBe("");
  });
});
