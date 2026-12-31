import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShelfFilterBar } from "@/components/pages/books/shelves/BookShelf/ShelfFilterBar";
import { parseShelfFilters, searchParamsRecord, shelfHref } from "@/server/library/shelf-filters";
import type { ShelfFilters, TopicLists } from "@/types/shelf.type";
import { expectAccessible } from "../../../../a11y";

const context = vi.hoisted(() => ({ showShelf: vi.fn() }));
vi.mock("@/hooks/use-books-context", () => ({ useBooksContext: () => context }));
// Each view the bar asked the shelf for, as its query string.
const shown = () => context.showShelf.mock.calls.map(([view]) => shelfHref(view));
// The sort menu reads the shelf from the context; it isn't what's tested here.
vi.mock("@/server/library/library.controller", () => ({ rememberTopicScope: vi.fn() }));
vi.mock("@/components/pages/books/shelves/BookShelf/ShelfOrderControls", () => ({ ShelfOrderControls: () => null }));

const topics: TopicLists = { genres: ["Fantasy"], tropes: [{ name: "Chosen One", genres: ["Fantasy"] }] };
const filtersFor = (query: string) => parseShelfFilters(searchParamsRecord(new URLSearchParams(query)));
const searchBox = () => screen.getByRole("searchbox", { name: /Search by title/ }) as HTMLInputElement;
// fireEvent rather than user-event: Testing Library's async wrapper waits on a
// real setTimeout, which fake timers never run.
const type = (value: string) => fireEvent.change(searchBox(), { target: { value } });
const enter = () => fireEvent.submit(searchBox().form as HTMLFormElement);
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const mount = (filters: ShelfFilters) => render(<ShelfFilterBar filters={filters} topics={topics} libraryTopics={{ genres: [], tropes: [] }} finishedYears={[2026, 2025, "none"]} libraryLanguages={["en", "pt", "none"]} onlyMyTopics={false} />);

beforeEach(() => {
  // Only the search delay: React and Base UI schedule their own work on the other timers.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ShelfFilterBar search", () => {
  it("searches once typing pauses", () => {
    mount(filtersFor("shelf=tbr"));
    type("dune");
    wait(499);
    expect(shown()).toEqual([]);
    wait(1);
    expect(shown()).toHaveLength(1);
    expect(shown()).toContain("/books/shelves?shelf=tbr&q=dune");
  });

  it("searches straight away on Enter", () => {
    mount(filtersFor("shelf=tbr"));
    type("dune");
    enter();
    expect(shown()).toContain("/books/shelves?shelf=tbr&q=dune");
    wait(500);
    expect(shown()).toHaveLength(1);
  });

  it("keeps the shelf's formats and topics in the search", () => {
    mount(filtersFor("shelf=finished&format=EBOOK&genre=Fantasy"));
    type("dune");
    enter();
    expect(shown()).toContain("/books/shelves?shelf=finished&format=EBOOK&genre=Fantasy&q=dune");
  });

  it("shows the whole shelf at once when the ✕ clears the box", () => {
    mount(filtersFor("shelf=tbr&q=dune"));
    expect(searchBox().value).toBe("dune");
    fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));
    expect(shown()).toContain("/books/shelves?shelf=tbr");
    expect(searchBox().value).toBe("");
    expect(document.activeElement).toBe(searchBox());
    expect(screen.queryByRole("button", { name: "Clear the search" })).toBeNull();
  });

  it("shows the whole shelf at once when the text is deleted", () => {
    mount(filtersFor("shelf=tbr&q=dune"));
    type("");
    expect(shown()).toContain("/books/shelves?shelf=tbr");
  });

  it("doesn't search again for the search already showing", () => {
    mount(filtersFor("shelf=tbr&q=dune"));
    type("dune ");
    enter();
    wait(500);
    expect(shown()).toEqual([]);
  });

  it("shows a search changed from outside", () => {
    const { rerender } = mount(filtersFor("shelf=tbr&q=dune"));
    rerender(<ShelfFilterBar filters={filtersFor("shelf=tbr&q=emma")} topics={topics} libraryTopics={{ genres: [], tropes: [] }} finishedYears={[2026, 2025, "none"]} libraryLanguages={["en", "pt", "none"]} onlyMyTopics={false} />);
    expect(searchBox().value).toBe("emma");
  });

  it("runs a pending search on the filters showing when it fires", () => {
    const { rerender } = mount(filtersFor("shelf=tbr"));
    type("dune");
    rerender(<ShelfFilterBar filters={filtersFor("shelf=tbr&format=AUDIO")} topics={topics} libraryTopics={{ genres: [], tropes: [] }} finishedYears={[2026, 2025, "none"]} libraryLanguages={["en", "pt", "none"]} onlyMyTopics={false} />);
    wait(500);
    expect(shown()).toContain("/books/shelves?shelf=tbr&format=AUDIO&q=dune");
  });

  it("keeps the search out of the URL: no action, no named fields", () => {
    mount(filtersFor("shelf=finished&format=EBOOK&genre=Fantasy"));
    const form = searchBox().form as HTMLFormElement;
    expect(form.getAttribute("action")).toBeNull();
    expect(form.querySelectorAll("input[name]")).toHaveLength(0);
  });
});

describe("ShelfFilterBar formats and topics", () => {
  it("adds a ticked format, keeping what's typed but not searched yet", () => {
    mount(filtersFor("shelf=tbr&format=EBOOK"));
    type("dune");
    fireEvent.click(screen.getByRole("checkbox", { name: "Physical" }));
    expect(shown()).toContain("/books/shelves?shelf=tbr&format=EBOOK&format=PHYSICAL&q=dune");
    // The typed search went with it, so the timer doesn't search again.
    wait(500);
    expect(shown()).toHaveLength(1);
  });

  it("removes an unticked format", () => {
    mount(filtersFor("shelf=tbr&format=EBOOK&format=AUDIO"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Ebook" }));
    expect(shown()).toContain("/books/shelves?shelf=tbr&format=AUDIO");
  });

  it("changes the genres and tropes through the topic filter", async () => {
    // findByRole polls on a real timer.
    vi.useRealTimers();
    mount(filtersFor("shelf=tbr&per=20"));
    fireEvent.click(screen.getByRole("button", { name: "Filter books" }));
    fireEvent.click(await screen.findByRole("button", { name: "Fantasy" }));
    expect(shown()).toContain("/books/shelves?shelf=tbr&genre=Fantasy&per=20");
    await expectAccessible();
  });
});

describe("ShelfFilterBar year finished", () => {
  const open = async (query: string) => {
    vi.useRealTimers();
    const user = userEvent.setup();
    mount(filtersFor(query));
    await user.click(screen.getByRole("button", { name: /^Filter books/ }));
    await screen.findByRole("dialog", { name: "Filter books" });
    return user;
  };
  const years = () => screen.queryByRole("list", { name: "Years finished" });
  const chip = (name: string) => screen.getByRole("button", { name });

  it("is only on Finished", async () => {
    await open("shelf=tbr");
    expect(years()).toBeNull();
  });

  it("picks a year with the keyboard, back on page 1 with the other filters kept", async () => {
    const user = await open("shelf=finished&format=EBOOK&q=dune&page=3");
    expect(within(years() as HTMLElement).getAllByRole("button").map((it) => it.textContent?.trim())).toEqual(["2026", "2025", "No date"]);
    await expectAccessible();
    chip("2025").focus();
    await user.keyboard("{Enter}");
    expect(shown()).toEqual(["/books/shelves?shelf=finished&format=EBOOK&year=2025&q=dune"]);
  });

  it("changes to another year, or none when it's pressed again", async () => {
    const user = await open("shelf=finished&year=none");
    expect(chip("No date").getAttribute("aria-pressed")).toBe("true");
    await user.click(chip("2026"));
    await user.click(chip("No date"));
    expect(shown()).toEqual(["/books/shelves?shelf=finished&year=2026", "/books/shelves?shelf=finished"]);
  });

  it("still lists a year whose last book left it", async () => {
    await open("shelf=finished&year=2019");
    expect(chip("2019").getAttribute("aria-pressed")).toBe("true");
  });

  it("counts on the button, and is cleared with the topics", () => {
    mount(filtersFor("shelf=finished&year=2025&genre=Fantasy&format=EBOOK"));
    expect(chip("Filter books, 2 selected")).toBeTruthy();
    fireEvent.click(chip("Clear filters"));
    expect(shown()).toEqual(["/books/shelves?shelf=finished&format=EBOOK"]);
  });

  it("stays when a format is ticked or a search runs", () => {
    mount(filtersFor("shelf=finished&year=2025"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Ebook" }));
    type("dune");
    enter();
    expect(shown()).toEqual([
      "/books/shelves?shelf=finished&format=EBOOK&year=2025",
      "/books/shelves?shelf=finished&year=2025&q=dune",
    ]);
  });
});

describe("ShelfFilterBar length and language", () => {
  const open = async (query: string) => {
    vi.useRealTimers();
    const user = userEvent.setup();
    mount(filtersFor(query));
    await user.click(screen.getByRole("button", { name: /^Filter books/ }));
    await screen.findByRole("dialog", { name: "Filter books" });
    return user;
  };
  const chip = (name: string) => screen.getByRole("button", { name });
  const chipsIn = (name: string) =>
    within(screen.getByRole("list", { name })).getAllByRole("button").map((it) => it.textContent?.trim());

  it("lists the lengths, and the languages in the reader's books, on any shelf", async () => {
    await open("shelf=tbr");
    expect(chipsIn("Lengths")).toEqual(["Novella", "Short", "Medium", "Long", "No pages"]);
    expect(chipsIn("Languages")).toEqual(["English", "Portuguese", "No language"]);
    await expectAccessible();
  });

  it("adds a length and a language with the keyboard, back on page 1 with the other filters kept", async () => {
    const user = await open("shelf=tbr&format=EBOOK&length=SHORT&q=dune&page=3");
    chip("Long").focus();
    await user.keyboard("{Enter}");
    chip("Portuguese").focus();
    await user.keyboard(" ");
    expect(shown()).toEqual([
      "/books/shelves?shelf=tbr&format=EBOOK&length=SHORT&length=LONG&q=dune",
      "/books/shelves?shelf=tbr&format=EBOOK&length=SHORT&lang=pt&q=dune",
    ]);
  });

  it("switches the AI's guesses off", async () => {
    const user = await open("shelf=tbr&length=LONG");
    await user.click(screen.getByRole("switch", { name: /^Only by page count/ }));
    expect(shown()).toEqual(["/books/shelves?shelf=tbr&length=LONG&pages=only"]);
  });

  it("switches them back on", async () => {
    const user = await open("shelf=tbr&length=LONG&pages=only");
    await user.click(screen.getByRole("switch", { name: /^Only by page count/ }));
    expect(shown()).toEqual(["/books/shelves?shelf=tbr&length=LONG"]);
  });

  it("still lists a language whose last book left it", async () => {
    const user = await open("shelf=tbr&lang=fr");
    await user.click(chip("French"));
    expect(shown()).toEqual(["/books/shelves?shelf=tbr"]);
  });

  it("counts on the button, and is cleared with the rest", () => {
    mount(filtersFor("shelf=tbr&length=LONG&length=none&pages=only&lang=en"));
    expect(chip("Filter books, 3 selected")).toBeTruthy();
    fireEvent.click(chip("Clear filters"));
    expect(shown()).toEqual(["/books/shelves?shelf=tbr"]);
  });

  it("stays when a format is ticked, a genre is picked or a search runs", async () => {
    const user = await open("shelf=tbr&length=LONG&pages=only&lang=en");
    await user.click(chip("Fantasy"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Ebook", hidden: true }));
    type("dune");
    enter();
    expect(shown()).toEqual([
      "/books/shelves?shelf=tbr&genre=Fantasy&length=LONG&pages=only&lang=en",
      "/books/shelves?shelf=tbr&format=EBOOK&length=LONG&pages=only&lang=en",
      "/books/shelves?shelf=tbr&length=LONG&pages=only&lang=en&q=dune",
    ]);
  });
});
