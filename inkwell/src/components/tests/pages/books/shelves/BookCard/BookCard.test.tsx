import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookCard } from "@/components/pages/books/shelves/BookCard";
import { ShelfSelectionProvider } from "@/components/pages/books/shelves/BookShelf/ShelfSelection";
import { parseShelfFilters, shelfHref } from "@/server/library/shelf-filters";
import type { ShelfBook } from "@/types/books.type";
import { expectAccessible } from "../../../../a11y";

const context = vi.hoisted(() => ({ filters: {} as ReturnType<typeof parseShelfFilters>, showShelf: vi.fn(), refresh: vi.fn() }));
const shown = () => context.showShelf.mock.calls.map(([view]) => shelfHref(view));
vi.mock("@/components/pages/context", () => ({ useBooksContext: () => context }));
// The menu's actions are useBookActions', tested on their own.
vi.mock("@/components/common/BookCardMenu", () => ({ BookCardMenu: () => null }));
vi.mock("@/server/library/library.controller", () => ({ heartBook: vi.fn(async () => ({})) }));
vi.mock("@/components/common/BookCover", () => ({ BookCover: () => null }));
vi.mock("next/link", () => ({ default: (props: Record<string, unknown>) => <a {...props} /> }));

const book: ShelfBook = {
  id: "ub-1",
  title: "Fourth Wing",
  authors: ["Rebecca Yarros"],
  coverUrl: null,
  status: "FINISHED",
  hearted: false,
  formats: ["EBOOK"],
  pageCount: null,
  audioMinutes: null,
  readDates: {},
  latestRead: { ended: { date: new Date(Date.UTC(2026, 2, 5)), precision: "DAY" } },
  earlierReads: 0,
  pastReads: [],
  acquiredValues: {},
  genre: "Fantasy",
  trope: "Enemies to Lovers",
  tags: ["dragons", "war college"],
};
// A pill's text, without its screen-reader label.
const words = (element: Element) => [...element.querySelectorAll("small")].map((word) => word.textContent).join(" ");
// Genre and tag pills are named by the card's visible "Genre (trope):" and
// "Tags:", so they're found by their action; others by their hidden label.
const PILL_ACTIONS: Record<string, string> = { "Genre and trope": "Show books like this", Tag: "Search this tag" };
const pills = (label: string) =>
  screen
    .getAllByRole("button")
    .filter((button) =>
      label in PILL_ACTIONS
        ? button.getAttribute("title") === PILL_ACTIONS[label]
        : button.querySelector(".sr-only")?.textContent === `${label}:`,
    );
const pill = (label: string, text: string) => {
  const found = pills(label).find((button) => words(button) === text);
  if (!found) throw new Error(`No ${label} pill reading “${text}”: ${pills(label).map(words).join(" | ")}`);
  return found;
};
const show = (changes: Partial<ShelfBook> = {}) =>
  render(
    <ShelfSelectionProvider>
      <ul>
        <BookCard book={{ ...book, ...changes }} />
      </ul>
    </ShelfSelectionProvider>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  context.filters = parseShelfFilters({ shelf: "finished", genre: "Romance" });
});

describe("BookCard pills", () => {
  it("shows genre and trope together, and filters the shelf by both", async () => {
    show();
    await expectAccessible();
    const genre = pill("Genre and trope", "Fantasy (Enemies to Lovers)");
    expect(genre.getAttribute("title")).toBe("Show books like this");
    await userEvent.click(genre);
    expect(shown()).toContain(
      "/books/shelves?shelf=finished&genre=Romance&genre=Fantasy&trope=Enemies+to+Lovers",
    );
  });

  it("doesn't add a genre that's already a filter", async () => {
    context.filters = parseShelfFilters({ shelf: "finished", genre: "Fantasy" });
    show({ trope: null });
    await userEvent.click(pill("Genre and trope", "Fantasy"));
    expect(shown()).toContain("/books/shelves?shelf=finished&genre=Fantasy");
  });

  it.each([
    ["a genre alone", { trope: null }, "Fantasy"],
    ["a trope alone", { genre: null }, "Enemies to Lovers"],
  ])("shows %s", (_label, changes, text) => {
    show(changes);
    expect(pill("Genre and trope", text)).toBeTruthy();
  });

  it("shows no genre pill without a genre or trope", () => {
    show({ genre: null, trope: null });
    expect(pills("Genre and trope")).toHaveLength(0);
  });

  it("capitalizes each tag's words and searches the tag as stored", async () => {
    show();
    expect(pill("Tag", "War College").getAttribute("title")).toBe("Search this tag");
    await userEvent.click(pill("Tag", "War College"));
    expect(shown()).toContain("/books/shelves?shelf=finished&genre=Romance&q=war+college");
  });

  it("shows three tags and the rest behind +N", async () => {
    show({ tags: ["a", "b", "c", "d", "e"] });
    expect(pills("Tag").map(words)).toEqual(["A", "B", "C"]);
    const more = pill("More tags", "+2");
    fireEvent.pointerDown(more, { pointerType: "touch" });
    fireEvent.click(more);
    expect(await screen.findByText("A, B, C, D, E")).toBeTruthy();
  });

  it("shows no +N with three tags or fewer", () => {
    show({ tags: ["a", "b", "c"] });
    expect(pills("Tag")).toHaveLength(3);
    expect(pills("More tags")).toHaveLength(0);
  });

  it("shows the read date and how many earlier reads there were", () => {
    show({ earlierReads: 2 });
    expect(screen.getByText("+2")).toBeTruthy();
    expect(screen.getByText(", 2 earlier reads")).toBeTruthy();
    expect(screen.getByText("5 Mar 26")).toBeTruthy();
  });

  it("says “1 earlier read” for one", () => {
    show({ earlierReads: 1 });
    expect(screen.getByText(", 1 earlier read")).toBeTruthy();
  });

  it("shows the book's page count", () => {
    show({ pageCount: 320 });
    expect(screen.getByText("320 pages")).toBeTruthy();
  });

  it("shows no page count when there isn't one", () => {
    show();
    expect(screen.queryByText(/pages?$/)).toBeNull();
  });

  it("shows no date pill without a read", () => {
    show({ latestRead: null, earlierReads: 0, genre: null, trope: null, tags: [] });
    expect(document.querySelectorAll("small")).toHaveLength(0);
  });

  it("names each pill with spaces between its words", () => {
    show();
    expect(screen.getByRole("button", { name: "Fantasy (Enemies to Lovers), Show books like this" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "War College, Search this tag" })).toBeTruthy();
    expect(pill("Tag", "War College").textContent).toBe("War College, Search this tag");
  });

  it("names the genre and tags once, by the card's own labels", () => {
    show();
    const card = screen.getByRole("listitem");
    expect(card.textContent).toContain("Genre (trope): Fantasy (Enemies to Lovers)");
    expect(card.textContent).not.toContain("Genre and trope:");
    expect(card.textContent).not.toContain("Tag:");
  });

  it("shows the genre and tags as plain text on a phone, so a tap opens the book", () => {
    const width = globalThis.innerWidth;
    globalThis.innerWidth = 375;
    try {
      show({ tags: ["war college"] });
      expect(screen.queryByRole("button", { name: /Show books like this/ })).toBeNull();
      expect(screen.queryByRole("button", { name: /Search this tag/ })).toBeNull();
      expect(screen.getByText("Fantasy (Enemies to Lovers)")).toBeTruthy();
    } finally {
      globalThis.innerWidth = width;
    }
  });

  it("clicking a pill doesn't select the book", async () => {
    show();
    await userEvent.click(pill("Tag", "Dragons"));
    expect(screen.getByRole("checkbox", { name: "Select Fourth Wing" }).getAttribute("aria-checked")).toBe("false");
  });
});

describe("BookCard opening and selecting", () => {
  const checkbox = () => screen.getByRole("checkbox", { name: "Select Fourth Wing" });
  // jsdom has no layout, so a cut-off title is faked by its heights.
  const clampTitle = () => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(40);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(20);
  };
  // fireEvent.click is false when the click's default (following the link) was stopped.
  const followsLink = (element: Element) => fireEvent.click(element);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is a link to the book's page", () => {
    show();
    const link = screen.getByText("Rebecca Yarros").closest("a");
    expect(link?.getAttribute("href")).toBe("/books/ub-1");
    expect(followsLink(screen.getByText("Rebecca Yarros"))).toBe(true);
  });

  it("selects only through the checkbox, which doesn't open the page", () => {
    show();
    expect(followsLink(checkbox())).toBe(false);
    expect(checkbox().getAttribute("aria-checked")).toBe("true");
  });

  it("filters by a pill without opening the page", () => {
    show();
    expect(followsLink(pill("Tag", "Dragons"))).toBe(false);
    expect(shown()).toContain("/books/shelves?shelf=finished&genre=Romance&q=dragons");
  });

  it("shows a cut-off title in full on a tap, without opening the page", async () => {
    clampTitle();
    show();
    const title = screen.getByText("Fourth Wing").closest("p") as HTMLElement;
    fireEvent.pointerDown(title, { pointerType: "touch" });
    expect(followsLink(title)).toBe(false);
    expect(await screen.findAllByText("Fourth Wing")).toHaveLength(2);
  });

  it("opens the page on a mouse click on the title", () => {
    clampTitle();
    show();
    const title = screen.getByText("Fourth Wing").closest("p") as HTMLElement;
    fireEvent.pointerDown(title, { pointerType: "mouse" });
    expect(followsLink(title)).toBe(true);
  });
});

describe("BookCard's heart (8.3c)", () => {
  const heart = () => screen.queryByRole("button", { name: "Mark Fourth Wing as most wanted" });

  it("is on a wishlist card, outside the card's link", async () => {
    show({ status: "WISHLIST", formats: [], latestRead: null });
    expect(heart()?.closest("a")).toBeNull();
    await expectAccessible();
    await userEvent.click(heart() as HTMLElement);
    expect(heart()?.getAttribute("aria-pressed")).toBe("true");
  });

  it("isn't on the other lists", () => {
    show();
    expect(heart()).toBeNull();
  });
});
