import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Editions } from "@/components/pages/books/details/Editions";
import * as editionsController from "@/server/library/editions.controller";
import { lookUpIsbn } from "@/server/library/library.controller";
import type { BookDetails, BookEditionDetails, EditionPreview, EditionSide } from "@/types/books.type";
import { expectAccessible } from "../../../a11y";
import { bookWith } from "../shelves/shelf-fixtures";

vi.mock("@/server/library/editions.controller", () => ({
  previewEdition: vi.fn(),
  saveEdition: vi.fn(),
  updateEdition: vi.fn(async () => ({})),
  makeMainEdition: vi.fn(async () => ({})),
  removeEdition: vi.fn(async () => ({})),
}));
vi.mock("@/server/library/library.controller", () => ({ lookUpIsbn: vi.fn(), previewSearchResult: vi.fn() }));
vi.mock("@/components/common/BookCover", () => ({ BookCover: () => null }));

const controller = vi.mocked(editionsController);
const ISBN = "9780441013593";

const en: BookEditionDetails = { bookId: "en", main: true, title: "Kingdom of Ash", authors: [], formats: ["EBOOK"], language: "en", publisher: "Bloomsbury" };
const pt: BookEditionDetails = { bookId: "pt", main: false, title: "Reino de Cinzas", authors: [], formats: [], language: "pt" };
const bookOf = (editions: BookEditionDetails[], hasOwnDetails = false): BookDetails => ({
  ...bookWith("ub", { title: "Kingdom of Ash" }),
  source: "MANUAL",
  addedAt: new Date("2026-01-01T00:00:00Z"),
  editions,
  hasOwnDetails,
  reads: [],
});
const side = (overrides: Partial<EditionSide>): EditionSide => ({
  title: "", subtitle: "", authors: "Sarah J. Maas", coverUrl: "", pageCount: "", publishedYear: "", publisher: "", language: "", isbn13: "", ...overrides,
});
const preview: EditionPreview = {
  now: side({ title: "Kingdom of Ash", language: "en", pageCount: "980" }),
  next: side({ title: "Reino de Cinzas", language: "pt", pageCount: "1000" }),
  nextWithEdits: side({ title: "Reino de Cinzas", language: "pt", pageCount: "980" }),
  hasEdits: false,
  status: "FINISHED",
  formats: ["EBOOK"],
  reads: 2,
  alreadyEdition: false,
};

const show = (book: BookDetails) => {
  const onChanged = vi.fn();
  render(<Editions book={book} onChanged={onChanged} />);
  return onChanged;
};
const find = async (found: EditionPreview = preview) => {
  controller.previewEdition.mockResolvedValue({ preview: found });
  await userEvent.click(screen.getByRole("button", { name: "Add or replace" }));
  await userEvent.type(await screen.findByRole("textbox", { name: /ISBN/ }), `${ISBN}{Enter}`);
  return screen.findByRole("table");
};
const openMenu = (title: string) => userEvent.click(screen.getByRole("button", { name: `Actions for the edition ${title}` }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(lookUpIsbn).mockResolvedValue({ preview: { title: "Reino de Cinzas", authors: [], from: "OPEN_LIBRARY" } });
});

describe("the list of editions", () => {
  it("shows each one's language, publisher and formats, and which is the main one", async () => {
    show(bookOf([en, pt]));
    const [first, second] = screen.getAllByRole("listitem");
    expect(first.textContent).toContain("Main");
    expect(first.textContent).toContain("English · Bloomsbury");
    expect(first.textContent).toContain("Ebook");
    expect(second.textContent).toContain("Portuguese");
    expect(second.textContent).toContain("Not owned");
    await expectAccessible();
  });

  it("doesn't call a book's only edition the main one, nor offer to remove it", async () => {
    show(bookOf([en]));
    expect(screen.queryByText("Main")).toBeNull();
    await openMenu("Kingdom of Ash");
    expect((await screen.findAllByRole("menuitem")).map((item) => item.textContent)).toEqual(["Edit language and formats"]);
  });

  it("edits the language and formats", async () => {
    const onChanged = show(bookOf([en, pt]));
    await openMenu("Reino de Cinzas");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit language and formats" }));
    const dialog = await screen.findByRole("dialog");
    await expectAccessible();
    await userEvent.click(within(dialog).getByRole("checkbox", { name: "Physical" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(controller.updateEdition).toHaveBeenCalledWith("ub", "pt", { formats: ["PHYSICAL"], language: "pt" });
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith("ub"));
  });

  it("makes another the main one, asking only when the reader edited details", async () => {
    show(bookOf([en, pt]));
    await openMenu("Reino de Cinzas");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Make it the main edition" }));
    expect(controller.makeMainEdition).toHaveBeenCalledWith("ub", "pt", true);
  });

  it("asks whether to keep the reader's own details", async () => {
    show(bookOf([en, pt], true));
    await openMenu("Reino de Cinzas");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Make it the main edition" }));
    expect(controller.makeMainEdition).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole("radio", { name: "Use the new edition’s" }));
    await userEvent.click(screen.getByRole("button", { name: "Make main" }));
    expect(controller.makeMainEdition).toHaveBeenCalledWith("ub", "pt", false);
  });

  it("removes one after asking", async () => {
    const onChanged = show(bookOf([en, pt]));
    await openMenu("Reino de Cinzas");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    expect(controller.removeEdition).not.toHaveBeenCalled();
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remove" }));
    expect(controller.removeEdition).toHaveBeenCalledWith("ub", "pt");
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });
});

describe("finding another edition", () => {
  it("shows only what's different, side by side", async () => {
    show(bookOf([en]));
    const table = await find();
    expect(controller.previewEdition).toHaveBeenCalledWith("ub", { isbn: "978-0-4410-1359-3" });
    expect(within(table).getAllByRole("rowheader").map((row) => row.textContent)).toEqual(["Cover", "Title", "Language", "Pages"]);
    expect(within(table).getByRole("row", { name: /Language/ }).textContent).toBe("LanguageEnglishPortuguese");
    expect(screen.queryByRole("radio", { name: "Keep mine" })).toBeNull();
    await expectAccessible();
  });

  it("keeps both, with the new one's formats, by keyboard", async () => {
    controller.saveEdition.mockResolvedValue({ userBookId: "ub" });
    const onChanged = show(bookOf([en]));
    await find();
    screen.getByRole("checkbox", { name: "Physical" }).focus();
    await userEvent.keyboard(" ");
    screen.getByRole("button", { name: "Add edition" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(controller.saveEdition).toHaveBeenCalledWith(
      "ub",
      { isbn: "978-0-4410-1359-3" },
      { mode: "ADD", formats: ["PHYSICAL"], main: false, keepEdits: true },
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith("ub"));
  });

  it("replaces, asking about the reader's details and showing what they change", async () => {
    controller.saveEdition.mockResolvedValue({ userBookId: "ub-2" });
    const onChanged = show(bookOf([en], true));
    const table = await find({ ...preview, hasEdits: true, merges: { status: "TO_READ", repeated: 1 } });
    await userEvent.click(screen.getByRole("radio", { name: "Replace the current edition" }));
    expect(within(table).queryByRole("rowheader", { name: "Pages" })).toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: "Use the new edition’s" }));
    expect(within(table).getByRole("rowheader", { name: "Pages" })).toBeTruthy();
    expect(screen.getByText(/You already have this edition, on TBR.*with 2 reads.*1 read ended on the same day/)).toBeTruthy();
    await expectAccessible();
    await userEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(controller.saveEdition).toHaveBeenCalledWith("ub", expect.anything(), { mode: "REPLACE", keepEdits: false });
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith("ub-2"));
  });

  it("only lets an edition the book has take the main one's place", async () => {
    show(bookOf([en, pt]));
    await find({ ...preview, alreadyEdition: true });
    expect(screen.getByRole("radio", { name: "Keep both editions" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("button", { name: "Replace" })).toBeTruthy();
  });

  it("stays open with the reason when it can't be saved or compared", async () => {
    controller.saveEdition.mockResolvedValue({ error: "Too many lookups." });
    const onChanged = show(bookOf([en]));
    await find();
    await userEvent.click(screen.getByRole("button", { name: "Add edition" }));
    expect(await screen.findByText("Too many lookups.")).toBeTruthy();
    expect(onChanged).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Find a different one" }));
    controller.previewEdition.mockResolvedValue({ error: "That's the edition you already have." });
    await userEvent.type(await screen.findByRole("textbox", { name: /ISBN/ }), `${ISBN}{Enter}`);
    expect(await screen.findByText("That's the edition you already have.")).toBeTruthy();
  });
});
