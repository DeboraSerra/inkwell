import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookCardMenu } from "@/components/common/BookCardMenu";
import { useBookActions } from "@/hooks/useBookActions";
import type { ShelfBook } from "@/types/books.type";
import { bookWith } from "../pages/books/shelves/shelf-fixtures";
import { expectAccessible } from "../a11y";

vi.mock("@/hooks/useBookActions");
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
  it("links a card's book to its page", async () => {
    await openMenu(bookWith("a", { status: "TO_READ" }));
    const details = await screen.findByRole("menuitem", { name: "Details" });
    expect(details.getAttribute("href")).toBe("/books/a");
  });

  it("is a labelled button on the book's own page, with no link to it, passing what to do after a change", async () => {
    const onPage = { onChanged: vi.fn(), onRemoved: vi.fn() };
    const book = bookWith("a", { status: "TO_READ" });
    render(<BookCardMenu book={book} onPage={onPage} />);
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    await screen.findByRole("menuitem", { name: "Edit" });
    expect(screen.queryByRole("menuitem", { name: "Details" })).toBeNull();
    expect(useBookActions).toHaveBeenCalledWith(book, onPage);
    await expectAccessible();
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
