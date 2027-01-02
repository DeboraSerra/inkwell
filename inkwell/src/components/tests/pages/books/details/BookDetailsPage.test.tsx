import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookDetailsPage } from "@/components/pages/books/details";
import userEvent from "@testing-library/user-event";
import type { BookDetails } from "@/types/books.type";
import { expectAccessible } from "../../../a11y";
import { bookWith } from "../shelves/shelf-fixtures";

const router = vi.hoisted(() => ({ refresh: vi.fn(), back: vi.fn(), push: vi.fn() }));
const history = vi.hoisted(() => ({ canGoBack: true }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/hooks/use-books-context", () => ({
  useBooksContext: () => ({ user: { timeZone: "Asia/Tokyo" }, filters: { shelf: "finished" }, refresh: vi.fn(), canGoBack: history.canGoBack }),
}));
vi.mock("@/server/library/library.controller", () => ({ heartBook: vi.fn(async () => ({})) }));
vi.mock("@/components/common/BookCover", () => ({ BookCover: () => null }));
vi.mock("@/components/pages/books/details/EditReadsDialog", () => ({
  EditReadsDialog: ({ open }: { open: boolean }) => (open ? <p>Edit reads dialog</p> : null),
}));
// The menu is tested on its own; here only what it's given matters.
const menu = vi.hoisted(() => ({ props: undefined as unknown }));
vi.mock("@/components/common/BookCardMenu", () => ({
  BookCardMenu: (props: unknown) => {
    menu.props = props;
    return <button type='button'>Actions</button>;
  },
}));

const full: BookDetails = {
  ...bookWith("ub-1", {
    title: "Dune",
    subtitle: "Book One",
    authors: ["Frank Herbert"],
    status: "FINISHED",
    formats: ["EBOOK", "AUDIO"],
    pageCount: 896,
    audioMinutes: 1260,
    isbn13: "9780441013593",
    genre: "Science Fiction",
    trope: "Chosen One",
    tags: ["desert", "politics"],
  }),
  description: "A desert planet.",
  publishedYear: 1965,
  publisher: "Chilton",
  lengthCategory: "LONG",
  source: "AMAZON_IMPORT",
  addedAt: new Date("2025-01-01T20:00:00Z"),
  acquired: { date: new Date("2019-03-01T00:00:00Z"), precision: "MONTH" },
  editions: [],
  hasOwnDetails: false,
  reads: [
    { id: "r2", outcome: "FINISHED", ended: { date: new Date("2024-05-01T00:00:00Z"), precision: "DAY" } },
    { id: "r1", outcome: "DNF", started: { date: new Date("2019-01-01T00:00:00Z"), precision: "YEAR" } },
  ],
};
const empty: BookDetails = {
  ...bookWith("ub-2", { title: "Untitled draft", authors: [], status: "WISHLIST", formats: [], pageCount: null }),
  source: "MANUAL",
  addedAt: new Date("2026-11-28T10:00:00Z"),
  editions: [],
  hasOwnDetails: false,
  reads: [],
};

const show = (book: BookDetails) => render(<BookDetailsPage book={book} topics={{ genres: [], tropes: [] }} />);
const details = () =>
  Object.fromEntries(
    within(screen.getByRole("region", { name: "Details" }))
      .getAllByRole("term")
      .map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );

beforeEach(() => {
  vi.clearAllMocks();
  history.canGoBack = true;
});

describe("BookDetailsPage", () => {
  it("shows the title as the page's heading, with the subtitle, authors and list", async () => {
    show(full);
    expect(screen.getByRole("heading", { level: 1, name: "Dune" })).toBeTruthy();
    expect(screen.getByText("Book One")).toBeTruthy();
    expect(screen.getByText("Frank Herbert")).toBeTruthy();
    expect(screen.getByText("On Finished")).toBeTruthy();
    await expectAccessible();
  });

  it("shows the added date only when the acquired date isn't known", () => {
    show({ ...full, acquired: undefined });
    expect(details()).toMatchObject({ Added: "2 Jan 25" });
    expect(details()).not.toHaveProperty("Acquired");
  });

  it("shows every detail", () => {
    show(full);
    expect(details()).toEqual({
      "Formats owned": "Ebook, Audiobook",
      Pages: "896 pages",
      "Audiobook length": "21 h",
      Length: "Long",
      Published: "1965",
      Publisher: "Chilton",
      ISBN: "9780441013593",
      Genre: "Science Fiction",
      Trope: "Chosen One",
      Tags: "Desert, Politics",
      Acquired: "Mar 19",
      Source: "Imported from Amazon",
    });
  });

  it("leaves out the details a book doesn't have", async () => {
    show(empty);
    expect(details()).toEqual({ "Formats owned": "Not owned", Added: "28 Nov 26", Source: "Added by hand" });
    expect(screen.queryByRole("region", { name: "Synopsis" })).toBeNull();
    expect(screen.getByText("Not read yet.")).toBeTruthy();
    await expectAccessible();
  });

  it("lists every read, latest first", () => {
    show(full);
    const reads = within(screen.getByRole("region", { name: "Reads" })).getAllByRole("listitem");
    expect(reads.map((read) => read.textContent)).toEqual(["1 May 2024", "DNFStarted 2019"]);
  });

  it("edits the read dates from the Reads section", () => {
    show(full);
    fireEvent.click(screen.getByRole("button", { name: "Edit read dates" }));
    expect(screen.getByText("Edit reads dialog")).toBeTruthy();
  });

  it("offers no edit when there are no reads", () => {
    show(empty);
    expect(screen.queryByRole("button", { name: "Edit read dates" })).toBeNull();
  });

  it("shows the synopsis", () => {
    show(full);
    expect(within(screen.getByRole("region", { name: "Synopsis" })).getByText("A desert planet.")).toBeTruthy();
  });

  it("goes back to the page it was opened from", async () => {
    show(full);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(router.back).toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("goes to the last shelf when there's no earlier page, as in a new tab", async () => {
    history.canGoBack = false;
    show(full);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(router.back).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/books/shelves?shelf=finished");
  });

  it("shows the book again after a change, and goes back after a delete", () => {
    show(full);
    const { onPage } = menu.props as { onPage: { onChanged: () => void; onRemoved: () => void } };
    onPage.onChanged();
    expect(router.refresh).toHaveBeenCalled();
    onPage.onRemoved();
    expect(router.back).toHaveBeenCalled();
  });
});

describe("BookDetailsPage's heart (8.3c)", () => {
  it("is there while the book is on the wishlist, and shows the page again once saved", async () => {
    show(empty);
    await userEvent.click(screen.getByRole("button", { name: "Mark Untitled draft as most wanted" }));
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it("isn't there for a book on another list", () => {
    show(full);
    expect(screen.queryByRole("button", { name: /most wanted/ })).toBeNull();
  });
});
