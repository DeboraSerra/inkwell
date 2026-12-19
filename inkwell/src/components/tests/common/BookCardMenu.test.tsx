import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookCardMenu } from "@/components/common/BookCardMenu";
import { useBookActions } from "@/hooks/useBookActions";
import { countDocumentsToEnrich } from "@/server/enrichment/enrichment.controller";
import type { ShelfBook } from "@/types/books.type";
import { bookWith } from "../pages/books/shelves/shelf-fixtures";
import { expectAccessible } from "../a11y";

vi.mock("@/hooks/useBookActions");
vi.mock("@/server/enrichment/enrichment.controller", () => ({ countDocumentsToEnrich: vi.fn() }));
// The dialogs are tested on their own; here only which one opens matters.
vi.mock("@/components/common/BookDialogs/MoveBookDialog", () => ({
  MoveBookDialog: ({ status }: { status: string }) => <p>Move dialog: {status}</p>,
}));
vi.mock("@/components/common/BookDialogs/EditBookDialog", () => ({
  EditBookDialog: ({ open }: { open: boolean }) => (open ? <p>Edit dialog</p> : null),
}));

const actions = {
  busy: false,
  move: vi.fn(),
  setFormats: vi.fn(),
  moveWithDates: vi.fn(),
  edit: vi.fn(),
  remove: vi.fn(),
  enrich: vi.fn(),
};

const openMenu = async (book: ShelfBook) => {
  render(<BookCardMenu book={book} />);
  await userEvent.click(screen.getByRole("button", { name: `Actions for ${book.title}` }));
};
const openSub = async (name: string) => {
  await userEvent.click(await screen.findByRole("menuitem", { name }));
};

beforeEach(() => {
  vi.clearAllMocks();
  actions.busy = false;
  vi.mocked(useBookActions).mockImplementation(() => actions);
});

describe("BookCardMenu", () => {
  it("passes the book page's callbacks to its actions", () => {
    const onPage = { onChanged: vi.fn(), onRemoved: vi.fn() };
    const book = bookWith("a", { status: "TO_READ" });
    render(<BookCardMenu book={book} onPage={onPage} />);
    expect(useBookActions).toHaveBeenCalledWith(book, onPage);
  });

  it("opens the book's details first in the menu", async () => {
    const book = bookWith("a", { status: "TO_READ" });
    await openMenu(book);
    const open = await screen.findByRole("menuitem", { name: /Open details/ });
    expect(open.getAttribute("href")).toBe(`/books/${book.id}`);
    expect(screen.getAllByRole("menuitem")[0]).toBe(open);
    await expectAccessible();
  });

  it("leaves Open details out on the book's own page", async () => {
    const book = bookWith("a", { status: "TO_READ" });
    render(<BookCardMenu book={book} onPage={{ onChanged: vi.fn(), onRemoved: vi.fn() }} />);
    await userEvent.click(screen.getByRole("button", { name: `Actions for ${book.title}` }));
    await screen.findByRole("menuitem", { name: /Edit/ });
    expect(screen.queryByRole("menuitem", { name: /Open details/ })).toBeNull();
  });

  it("offers the lists an owned TBR book can move to", async () => {
    await openMenu(bookWith("a", { status: "TO_READ", formats: ["EBOOK"] }));
    await openSub("Mark as");
    await screen.findByRole("menuitem", { name: "Reading" });
    const submenu = screen.getAllByRole("menu").at(-1) as HTMLElement;
    const targets = within(submenu).getAllByRole("menuitem").map((item) => item.textContent);
    // An owned book can't go back to the wishlist.
    expect(targets).toEqual(["Reading", "Finished", "DNF"]);
    await expectAccessible();
  });

  it("offers no AI enrichment for a shared book", async () => {
    await openMenu(bookWith("a"));
    await screen.findByRole("menuitem", { name: /Edit/ });
    expect(screen.queryByRole("menuitem", { name: /Enrich with AI/ })).toBeNull();
  });

  it("enriches a private document only once the reader confirms", async () => {
    await openMenu(bookWith("a", { canEnrich: true }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Enrich with AI/ }));
    const dialog = screen.getByRole("dialog", { name: "Enrich with AI?" });
    expect(dialog.textContent).toContain("The files themselves are never sent.");
    expect(await within(dialog).findByText("This document, “Book a”.")).toBeTruthy();
    expect(actions.enrich).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Enrich" }));
    expect(actions.enrich).toHaveBeenCalledWith(false);
  });

  it("offers this document or all the waiting ones, in the same dialog as the selection", async () => {
    vi.mocked(countDocumentsToEnrich).mockResolvedValue(7);
    await openMenu(bookWith("a", { canEnrich: true }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Enrich with AI/ }));
    expect(await screen.findByRole("radio", { name: "This document, “Book a”" })).toBeTruthy();
    await userEvent.click(screen.getByRole("radio", { name: "All 7 documents waiting in your library" }));
    await userEvent.click(screen.getByRole("button", { name: "Enrich" }));
    expect(actions.enrich).toHaveBeenCalledWith(true);
    await expectAccessible();
  });

  it("sends nothing when the reader cancels", async () => {
    await openMenu(bookWith("a", { canEnrich: true }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Enrich with AI/ }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(actions.enrich).not.toHaveBeenCalled();
  });

  it("moves to TBR or DNF at once", async () => {
    await openMenu(bookWith("a", { status: "READING" }));
    await openSub("Mark as");
    await userEvent.click(await screen.findByRole("menuitem", { name: "DNF" }));
    expect(actions.move).toHaveBeenCalledWith("DNF");
  });

  it.each(["Reading", "Finished"])("asks for dates when moving to %s", async (label) => {
    await openMenu(bookWith("a", { status: "TO_READ", formats: ["EBOOK"] }));
    await openSub("Mark as");
    await userEvent.click(await screen.findByRole("menuitem", { name: label }));
    expect(actions.move).not.toHaveBeenCalled();
    expect(screen.getByText(`Move dialog: ${label === "Reading" ? "READING" : "FINISHED"}`)).toBeTruthy();
  });

  it("ticks the owned formats and changes them", async () => {
    await openMenu(bookWith("a", { formats: ["EBOOK"] }));
    await openSub("Formats owned");
    const ebook = await screen.findByRole("menuitemcheckbox", { name: "Ebook" });
    expect(ebook.getAttribute("aria-checked")).toBe("true");
    await userEvent.click(screen.getByRole("menuitemcheckbox", { name: "Physical" }));
    expect(actions.setFormats).toHaveBeenCalledWith(["EBOOK", "PHYSICAL"]);
  });

  it("unticks a format", async () => {
    await openMenu(bookWith("a", { formats: ["EBOOK", "AUDIO"] }));
    await openSub("Formats owned");
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Ebook" }));
    expect(actions.setFormats).toHaveBeenCalledWith(["AUDIO"]);
  });

  it("opens the edit dialog", async () => {
    await openMenu(bookWith("a"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    expect(screen.getByText("Edit dialog")).toBeTruthy();
  });

  it("asks before deleting, naming the book", async () => {
    await openMenu(bookWith("a", { title: "Dune" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete this book?" });
    expect(dialog.textContent).toContain("“Dune” will be removed");
    expect(actions.remove).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(actions.remove).toHaveBeenCalled();
    await expectAccessible();
  });

  it("disables its actions while the book is busy", async () => {
    actions.busy = true;
    await openMenu(bookWith("a"));
    expect((await screen.findByRole("menuitem", { name: "Edit" })).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("menuitem", { name: "Delete" }).getAttribute("aria-disabled")).toBe("true");
  });
});
