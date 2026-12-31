import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { partsOfDate } from "@/lib/date-input";
import AddBookForm from "@/components/pages/books/new/AddBookForm";
import { toast } from "@/components/ui/toast";
import * as controller from "@/server/library/library.controller";
import type { BookFormBook, BookFormResult, IsbnPreview } from "@/types/books.type";
import type { TopicLists } from "@/types/shelf.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
// The "View the shelf" link of a book already in the library.
vi.mock("@/hooks/use-books-context", () => ({ useBooksContext: () => ({ prepareShelf: vi.fn() }) }));
vi.mock("@/server/library/library.controller", () => ({
  addBookByIsbn: vi.fn(),
  addManualBook: vi.fn(),
  addSearchBook: vi.fn(),
  lookUpIsbn: vi.fn(),
  previewSearchResult: vi.fn(),
}));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: unknown }) => <a href={href}>{children as never}</a> }));

const actions = vi.mocked(controller);
const field = (label: string | RegExp) => screen.getByLabelText(label, { selector: "input, textarea" }) as HTMLInputElement;
const submitted = (submit: ReturnType<typeof vi.fn>) => submit.mock.calls.at(-1)?.[0] as FormData;
// The Acquired field's Day, Month and Year, as one "DD/MM/YYYY" string.
const acquiredDate = () => {
  const group = within(screen.getByRole("group", { name: "Acquired" }));
  return ["Day", "Month", "Year"].map((label) => (group.getByLabelText(label) as HTMLInputElement).value).join("/");
};
const today = () => {
  const { day, month, year } = partsOfDate(new Date());
  return `${day}/${month}/${year}`;
};

const shelfBook: BookFormBook = {
  title: "Dune",
  subtitle: "Book One",
  authors: ["Frank Herbert"],
  coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
  pageCount: 896,
  isbn13: "9780441013593",
  formats: ["PHYSICAL"],
  status: "TO_READ",
  genre: "Science Fiction",
  trope: "Chosen One",
  tags: ["desert", "politics"],
};
const topics: TopicLists = {
  genres: ["Fantasy", "Science Fiction"],
  tropes: [{ name: "Chosen One", genres: ["Fantasy", "Science Fiction"] }],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AddBookForm: adding by hand", () => {
  it("asks for the title and authors before sending anything", async () => {
    const submit = vi.fn();
    render(<AddBookForm submit={submit} />);
    await expectAccessible();
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    expect(submit).not.toHaveBeenCalled();
    expect(toast.add).toHaveBeenCalledWith({ description: "Title is required.", type: "error" });
    expect(toast.add).toHaveBeenCalledWith({ description: "Authors is required.", type: "error" });
    expect(field("Title*").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(field("Title*"));
    await expectAccessible();
  });

  it("clears a field's error once it's typed in", async () => {
    render(<AddBookForm submit={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await userEvent.type(field("Title*"), "Dune");
    expect(field("Title*").getAttribute("aria-invalid")).toBeNull();
    expect(field("Authors*").getAttribute("aria-invalid")).toBe("true");
  });

  it("sends the form, shows the message and starts again empty", async () => {
    const submit = vi.fn(async (): Promise<BookFormResult> => ({ ok: true, message: "Added “Dune” to TBR." }));
    const onDone = vi.fn();
    render(<AddBookForm submit={submit} hidden={{ source: "MANUAL" }} onDone={onDone} />);
    await userEvent.type(field("Title*"), "Dune");
    await userEvent.type(field(/^Authors/), "Frank Herbert");
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const data = submitted(submit);
    expect(data.get("title")).toBe("Dune");
    expect(data.get("authors")).toBe("Frank Herbert");
    expect(data.get("source")).toBe("MANUAL");
    expect(toast.add).toHaveBeenCalledWith({ description: "Added “Dune” to TBR." });
    expect(field("Title*").value).toBe("");
  });

  it("keeps what was typed when the server refuses it", async () => {
    const submit = vi.fn(async (): Promise<BookFormResult> => ({ ok: false, error: "Enter a valid ISBN." }));
    render(<AddBookForm submit={submit} />);
    await userEvent.type(field("Title*"), "Dune");
    await userEvent.type(field(/^Authors/), "Frank Herbert");
    await userEvent.type(field(/^ISBN/), "123");
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(toast.add).toHaveBeenCalledWith({ description: "Enter a valid ISBN.", type: "error" }));
    expect(field("Title*").value).toBe("Dune");
  });

  it("hyphenates the ISBN as it's typed", async () => {
    render(<AddBookForm submit={vi.fn()} />);
    await userEvent.type(field(/^ISBN/), "9780441013593");
    expect(field(/^ISBN/).value).toBe("978-0-4410-1359-3");
  });

  it("goes through addManualBook by default", async () => {
    actions.addManualBook.mockResolvedValue({ message: "Added." });
    render(<AddBookForm />);
    await userEvent.type(field("Title*"), "Dune");
    await userEvent.type(field(/^Authors/), "Frank Herbert");
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(actions.addManualBook).toHaveBeenCalledWith({}, expect.any(FormData)));
  });

  it("asks when the book was acquired only once a format is ticked", async () => {
    render(<AddBookForm submit={vi.fn()} />);
    expect(screen.queryByText("Acquired")).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: /Physical/ }));
    expect(screen.getByText("Acquired")).toBeTruthy();
  });

  it("starts the acquired date at today with the first format", async () => {
    render(<AddBookForm submit={vi.fn()} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Physical/ }));
    expect(acquiredDate()).toBe(today());
    await expectAccessible();
  });

  it("keeps a typed or cleared date when another format is ticked", async () => {
    render(<AddBookForm submit={vi.fn()} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Physical/ }));
    const group = within(screen.getByRole("group", { name: "Acquired" }));
    await userEvent.clear(group.getByLabelText("Day"));
    await userEvent.clear(group.getByLabelText("Month"));
    await userEvent.clear(group.getByLabelText("Year"));
    await userEvent.type(group.getByLabelText("Year"), "2020");
    await userEvent.click(screen.getByRole("checkbox", { name: /Ebook/ }));
    expect(acquiredDate()).toBe("//2020");
  });

  it("leaves out its own button when a dialog submits it", () => {
    render(<AddBookForm submit={vi.fn()} formId='edit-form' />);
    expect(screen.queryByRole("button", { name: "Add book" })).toBeNull();
  });

  it("shows no genre, trope or tags pickers for a new book", () => {
    render(<AddBookForm submit={vi.fn()} />);
    expect(screen.queryByLabelText("Tags")).toBeNull();
  });
});

describe("AddBookForm: editing a shelf book", () => {
  const editing = { status: "TO_READ" as const, formats: ["PHYSICAL" as const] };

  it("leaves an edited book's empty acquired date empty", () => {
    render(<AddBookForm book={shelfBook} editing={editing} submit={vi.fn()} />);
    expect(acquiredDate()).toBe("//");
  });

  it("fills every field from the book", () => {
    render(<AddBookForm book={shelfBook} editing={editing} submit={vi.fn()} />);
    expect(field("Title*").value).toBe("Dune");
    expect(field("Subtitle").value).toBe("Book One");
    expect(field(/^Authors/).value).toBe("Frank Herbert");
    expect(field("Pages").value).toBe("896");
    expect(field(/^ISBN/).value).toBe("978-0-4410-1359-3");
    expect(field("Cover image URL").value).toBe(shelfBook.coverUrl);
  });

  it("locks the catalog's title, subtitle and ISBN, and not the reader's details", () => {
    render(<AddBookForm book={shelfBook} editing={editing} canEdit={false} submit={vi.fn()} />);
    expect(field(/^Title/).disabled).toBe(true);
    expect(field("Subtitle").disabled).toBe(true);
    expect(field(/^ISBN/).disabled).toBe(true);
    expect(field(/^Authors/).disabled).toBe(false);
    expect(field("Pages").disabled).toBe(false);
    expect(field("Cover image URL").disabled).toBe(false);
    expect(screen.getByText(/only change for you/)).toBeTruthy();
  });

  it("lets a locked book be saved with its authors emptied, to go back to the catalog's", async () => {
    const submit = vi.fn(async (): Promise<BookFormResult> => ({ ok: true }));
    const onDone = vi.fn();
    render(<AddBookForm book={shelfBook} editing={editing} canEdit={false} submit={submit} onDone={onDone} />);
    await userEvent.clear(field(/^Authors/));
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    // Disabled fields aren't sent, so the catalog's title can't be changed.
    expect(submitted(submit).has("title")).toBe(false);
    expect(submitted(submit).get("authors")).toBe("");
  });

  it("keeps the edited values after saving, since the dialog closes instead", async () => {
    const submit = vi.fn(async (): Promise<BookFormResult> => ({ ok: true, message: "Saved." }));
    render(<AddBookForm book={shelfBook} editing={editing} submit={submit} submitLabel='Save' />);
    await userEvent.clear(field("Pages"));
    await userEvent.type(field("Pages"), "900");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(submit).toHaveBeenCalled());
    expect(field("Pages").value).toBe("900");
  });

  it("shows the reader's genre, trope and tags with the curated lists", () => {
    render(<AddBookForm book={shelfBook} editing={editing} topics={topics} submit={vi.fn()} />);
    const form = document.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("genre")).toBe("Science Fiction");
    expect(new FormData(form).get("trope")).toBe("Chosen One");
    expect(field("Tags").value).toBe("desert, politics");
  });

  it("reports when it's busy saving", async () => {
    let finish: (result: BookFormResult) => void = () => {};
    const submit = vi.fn(() => new Promise<BookFormResult>((resolve) => (finish = resolve)));
    const onPendingChange = vi.fn();
    render(<AddBookForm book={shelfBook} editing={editing} submit={submit} onPendingChange={onPendingChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(onPendingChange).toHaveBeenLastCalledWith(true));
    await act(async () => finish({ ok: true }));
    expect(onPendingChange).toHaveBeenLastCalledWith(false);
  });
});

describe("AddBookForm: a book already in the library", () => {
  it("locks its details, hides the status and only adds formats", () => {
    render(<AddBookForm book={shelfBook} addFormatsOnly submit={vi.fn()} />);
    for (const label of [/^Title/, "Subtitle", /^ISBN/, /^Authors/, "Pages", "Cover image URL"]) {
      expect(field(label).disabled).toBe(true);
    }
    expect(screen.queryByText("Status")).toBeNull();
    expect(screen.getByText(/only adds the formats you tick/)).toBeTruthy();
  });

  it("doesn't require the locked title and authors", async () => {
    const submit = vi.fn(async (): Promise<BookFormResult> => ({ ok: true }));
    render(<AddBookForm book={shelfBook} addFormatsOnly submit={submit} />);
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(submit).toHaveBeenCalled());
    expect(toast.add).not.toHaveBeenCalledWith(expect.objectContaining({ type: "error" }));
  });
});

describe("AddBookForm: lookups", () => {
  const preview: IsbnPreview = {
    isbn13: "9780441013593",
    title: "Dune",
    authors: ["Frank Herbert"],
    pageCount: 896,
    from: "OPEN_LIBRARY",
  };

  const lookUp = async (found: IsbnPreview) => {
    actions.lookUpIsbn.mockResolvedValue({ preview: found });
    render(<AddBookForm lookups />);
    await userEvent.type(field(/^ISBN/), "9780441013593");
    await userEvent.click(screen.getByRole("button", { name: "Look up" }));
    await screen.findByRole("button", { name: "Not this book" });
  };

  it("adds by hand a title the search didn't find", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ results: [] })));
    actions.addManualBook.mockResolvedValue({});
    try {
      render(<AddBookForm lookups />);
      await userEvent.type(screen.getByRole("combobox", { name: "Title" }), "My notes");
      await screen.findByText(/No books found/);
      await userEvent.click(document.body);
      await userEvent.type(field(/Authors/), "Ada Reader");
      await userEvent.click(screen.getByRole("button", { name: "Add book" }));
      await waitFor(() => expect(actions.addManualBook).toHaveBeenCalled());
      const sent = actions.addManualBook.mock.calls[0].find((arg) => arg instanceof FormData) as FormData | undefined;
      expect(sent?.get("title")).toBe("My notes");
      expect(sent?.get("authors")).toBe("Ada Reader");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("fills the form from a looked-up ISBN, with the catalog's details locked", async () => {
    await lookUp(preview);
    expect(actions.lookUpIsbn).toHaveBeenCalledWith("978-0-4410-1359-3");
    expect(field(/^Title/).value).toBe("Dune");
    expect(field(/^Title/).disabled).toBe(true);
    expect(field(/^ISBN/).disabled).toBe(true);
    expect(field(/^Authors/).disabled).toBe(false);
    expect(field("Publisher").value).toBe("");
  });

  it("starts from the edition's publisher, which the reader can change for them", async () => {
    actions.addBookByIsbn.mockResolvedValue({ message: "Added." });
    await lookUp({ ...preview, publisher: "Ace" });
    expect(field("Publisher").value).toBe("Ace");
    await userEvent.clear(field("Publisher"));
    await userEvent.type(field("Publisher"), "Orbit");
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(actions.addBookByIsbn).toHaveBeenCalled());
    expect((actions.addBookByIsbn.mock.calls[0][1] as FormData).get("publisher")).toBe("Orbit");
  });

  it("adds a looked-up book by its ISBN", async () => {
    actions.addBookByIsbn.mockResolvedValue({ message: "Added “Dune” to TBR." });
    await lookUp(preview);
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(actions.addBookByIsbn).toHaveBeenCalled());
    const data = actions.addBookByIsbn.mock.calls[0][1] as FormData;
    expect(data.get("isbn")).toBe("9780441013593");
    expect(actions.addManualBook).not.toHaveBeenCalled();
    // Back to a blank form with the lookup.
    expect(await screen.findByRole("button", { name: "Look up" })).toBeTruthy();
  });

  it("adds a search result without an ISBN by its record", async () => {
    actions.addSearchBook.mockResolvedValue({ message: "Added." });
    await lookUp({ ...preview, isbn13: undefined, ref: { source: "GOOGLE_BOOKS", sourceId: "g1" } });
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await waitFor(() => expect(actions.addSearchBook).toHaveBeenCalled());
    const data = actions.addSearchBook.mock.calls[0][1] as FormData;
    expect(data.get("source")).toBe("GOOGLE_BOOKS");
    expect(data.get("sourceId")).toBe("g1");
  });

  describe("with a document that may be the same book (8.3b)", () => {
    const document = (id: string, title: string, authors: string[] = []) => ({
      id,
      title,
      authors,
      copy: { status: "FINISHED" as const, formats: ["EBOOK" as const], acquiredValues: { acquiredYear: "2020" } },
    });
    const one = document("ub-doc", "Dune");
    const send = async (name: string) => {
      actions.addBookByIsbn.mockResolvedValue({ message: "Done." });
      await userEvent.click(screen.getByRole("button", { name }));
      await waitFor(() => expect(actions.addBookByIsbn).toHaveBeenCalled());
      return actions.addBookByIsbn.mock.calls[0][1] as FormData;
    };
    // The page behind an open dialog is hidden from roles, so wait for the
    // dialog rather than for "Not this book".
    const lookUpClose = async (closeDocuments: IsbnPreview["closeDocuments"]) => {
      actions.lookUpIsbn.mockResolvedValue({ preview: { ...preview, closeDocuments } });
      render(<AddBookForm lookups />);
      await userEvent.type(field(/^ISBN/), "9780441013593");
      await userEvent.click(screen.getByRole("button", { name: "Look up" }));
      return screen.findByRole("dialog");
    };

    it("replaces a sure match without asking", async () => {
      await lookUp({ ...preview, inLibrary: one.copy, replaces: one });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect((await send("Replace document")).get("documentId")).toBe("ub-doc");
    });

    it("asks about a close one, and replaces it on “Replace”", async () => {
      const dialog = await lookUpClose([one]);
      expect(dialog.textContent).toContain("close match for “Dune”");
      expect(dialog.textContent).toContain("Dune, with no author");
      await expectAccessible();
      await userEvent.click(screen.getByRole("button", { name: "Replace" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      // Nothing is saved until the form is sent.
      expect(actions.addBookByIsbn).not.toHaveBeenCalled();
      expect(screen.getByText(/replaces your document “Dune”/)).toBeTruthy();
      expect(acquiredDate()).toBe("//2020");
      await waitFor(() =>
        expect(globalThis.document.activeElement).toBe(screen.getByRole("region", { name: /Found Dune/ })),
      );
      expect((await send("Replace document")).get("documentId")).toBe("ub-doc");
    });

    it.each([
      ["“Keep both”", () => userEvent.click(screen.getByRole("button", { name: "Keep both" }))],
      ["Escape", () => userEvent.keyboard("{Escape}")],
    ])("adds the book on its own on %s", async (_label, dismiss) => {
      await lookUpClose([one]);
      await dismiss();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect((await send("Add book")).get("documentId")).toBeNull();
    });

    it("lets the reader pick among several", async () => {
      await lookUpClose([one, document("ub-other", "Dune - Herbert", ["Calibre"])]);
      await expectAccessible();
      await userEvent.click(screen.getByRole("radio", { name: "Dune - Herbert, by Calibre" }));
      await userEvent.click(screen.getByRole("button", { name: "Replace" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect((await send("Replace document")).get("documentId")).toBe("ub-other");
    });
  });

  it("moves focus to the found book, which the lookup's remount would drop", async () => {
    await lookUp(preview);
    const found = screen.getByRole("region", { name: "Found Dune by Frank Herbert" });
    await waitFor(() => expect(document.activeElement).toBe(found));
  });

  it("goes back to a blank form with the typed ISBN on “Not this book”", async () => {
    await lookUp(preview);
    await userEvent.click(screen.getByRole("button", { name: "Not this book" }));
    await waitFor(() => expect(document.activeElement).toBe(field(/^ISBN/)));
    expect(field(/^ISBN/).value).toBe("978-0-4410-1359-3");
    expect(field(/^ISBN/).disabled).toBe(false);
    expect(screen.getByRole("button", { name: "Look up" })).toBeTruthy();
  });

  it("offers to add formats to a book already in the library", async () => {
    await lookUp({ ...preview, inLibrary: { status: "FINISHED", formats: ["EBOOK"], acquiredValues: {} } });
    expect(screen.getByRole("button", { name: "Add formats" })).toBeTruthy();
    expect(screen.getByText(/Already in your library, on Finished/)).toBeTruthy();
    expect(field(/^Authors/).disabled).toBe(true);
    expect(screen.getByRole("checkbox", { name: /Ebook/ }).getAttribute("aria-checked")).toBe("true");
  });

  it("shows the stored acquired date of a book already in the library, not today", async () => {
    await lookUp({
      ...preview,
      inLibrary: { status: "TO_READ", formats: ["EBOOK"], acquiredValues: { acquiredMonth: "03", acquiredYear: "2021" } },
    });
    expect(acquiredDate()).toBe("/03/2021");
  });

  it("starts at today for a book already in the library with no stored date", async () => {
    await lookUp({ ...preview, inLibrary: { status: "TO_READ", formats: ["EBOOK"], acquiredValues: {} } });
    expect(acquiredDate()).toBe(today());
  });
});
