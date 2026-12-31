import { beforeEach, describe, expect, it, vi } from "vitest";
import { deletePrivateBook } from "@/server/books/book.model";
import { findEdition, findOrCreateEdition } from "@/server/books/book.service";
import { NotFoundError, ValidationError } from "@/server/errors";
import * as editionModel from "@/server/library/book-edition.model";
import * as libraryModel from "@/server/library/library.model";
import * as readModel from "@/server/library/read-through.model";
import * as replacedModel from "@/server/library/replaced-book.model";
import { lookupById, lookupIsbn } from "@/server/metadata/metadata.service";
import { recordTbrChanges } from "@/server/tbr/tbr.service";

vi.mock("@/server/books/book.model");
vi.mock("@/server/books/book.service");
vi.mock("@/server/library/book-edition.model");
vi.mock("@/server/library/library.model");
vi.mock("@/server/library/read-through.model");
vi.mock("@/server/library/replaced-book.model");
vi.mock("@/server/metadata/metadata.service");
vi.mock("@/server/series/tracked-series.model");
vi.mock("@/server/tbr/tbr.service");
vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));

const service = await import("@/server/library/editions.service");
const library = vi.mocked(libraryModel);
const rows = vi.mocked(editionModel);
const reads = vi.mocked(readModel);

const USER = "user-1";
const ISBN = { isbn: "9780441013593" };
const catalog = (id: string, overrides = {}) => ({
  id, ownerId: null, title: id, subtitle: null, authors: ["Author"], coverUrl: null, pageCount: 100, publishedYear: null,
  publisher: null, language: null, isbn13: null, dedupeKey: `${id}|author`, openLibraryId: null, googleBooksId: null, ...overrides,
});
const entry = (id: string, bookId: string, overrides = {}) => ({
  id, bookId, status: "TO_READ", formats: ["EBOOK"], authors: [], authorSearch: "", pageCount: null, coverUrl: null,
  acquiredAt: null, acquiredAtPrecision: "DAY", book: catalog(bookId), readThroughs: [], ...overrides,
});

// The library: every entry by id, and which entry each book is in.
let entries: ReturnType<typeof entry>[] = [];
let editions: Record<string, { bookId: string; formats: string[]; language: string | null }[]> = {};

beforeEach(() => {
  vi.resetAllMocks();
  entries = [entry("ub", "en")];
  editions = {};
  const byId = async (_user: string, id: string) => entries.find((e) => e.id === id) ?? null;
  library.findUserBook.mockImplementation(byId as never);
  library.findEntryToReplace.mockImplementation(byId as never);
  library.findUserBookByBookId.mockImplementation((async (_user: string, bookId: string) =>
    entries.find((e) => e.bookId === bookId || editions[e.id]?.some((row) => row.bookId === bookId)) ?? null) as never);
  rows.findEditions.mockImplementation((async (_user: string, id: string) => editions[id] ?? []) as never);
  rows.findEditionsWithBooks.mockImplementation((async (_user: string, id: string) =>
    (editions[id] ?? []).map((row) => ({ ...row, book: catalog(row.bookId) }))) as never);
  reads.findChangeableReads.mockResolvedValue([]);
  vi.mocked(lookupIsbn).mockResolvedValue({ found: "catalog", book: catalog("pt", { language: "pt" }) } as never);
});

const replace = (keepEdits = true) => service.saveEdition(USER, "ub", ISBN, { mode: "REPLACE", keepEdits });
const add = (options = {}) => service.saveEdition(USER, "ub", ISBN, { mode: "ADD", formats: ["PHYSICAL"], main: false, keepEdits: true, ...options });
const savedEditions = () => rows.setEditions.mock.calls.at(-1)?.slice(1, 3);

describe("replacing the main edition", () => {
  it("points the same entry at the new book, and remembers the old one", async () => {
    expect((await replace()).userBookId).toBe("ub");
    expect(library.changeUserBookBook).toHaveBeenCalledWith(USER, "ub", "pt", "tx");
    expect(savedEditions()).toEqual(["ub", []]);
    expect(replacedModel.createReplacedBook).toHaveBeenCalledWith(USER, { userBookId: "ub", bookId: "en", dedupeKey: "en|author" }, "tx");
    // A shared book is other readers' too.
    expect(deletePrivateBook).not.toHaveBeenCalled();
    expect(library.clearOwnDetails).not.toHaveBeenCalled();
  });

  it("takes the reader's own details off when they ask", async () => {
    await replace(false);
    expect(library.clearOwnDetails).toHaveBeenCalledWith(USER, "ub", "tx");
  });

  it("deletes the reader's own document, kept by its key", async () => {
    entries = [entry("ub", "doc", { book: catalog("doc", { ownerId: USER }) })];
    await replace();
    expect(deletePrivateBook).toHaveBeenCalledWith(USER, "doc", "tx");
    expect(replacedModel.createReplacedBook).toHaveBeenCalledWith(USER, { userBookId: "ub", bookId: null, dedupeKey: "doc|author" }, "tx");
  });

  it("merges into the entry the reader has for the new one, with the reads of both", async () => {
    entries.push(entry("ub-pt", "pt", { status: "FINISHED", formats: ["PHYSICAL"] }));
    const start = { startedAt: null, startedAtPrecision: "DAY" };
    reads.findChangeableReads.mockResolvedValue([
      { id: "r-new", userBookId: "ub-pt", ...start },
      { id: "r-old", userBookId: "ub", ...start },
    ] as never);
    expect((await replace()).userBookId).toBe("ub-pt");
    expect(reads.joinReads).toHaveBeenCalledWith(USER, "r-old", "r-new", "tx");
    expect(reads.moveReads).toHaveBeenCalledWith(USER, "ub", "ub-pt", "tx");
    expect(library.updateMergedUserBook).toHaveBeenCalledWith(
      USER, "ub-pt", expect.objectContaining({ status: "FINISHED", formats: ["PHYSICAL", "EBOOK"] }), "tx",
    );
    expect(library.deleteUserBook).toHaveBeenCalledWith(USER, "ub", "tx");
    expect(replacedModel.moveReplacedBooks).toHaveBeenCalledWith(USER, "ub", "ub-pt", "tx");
    expect(recordTbrChanges).toHaveBeenCalledTimes(1);
  });

  it("makes another of its editions the main one, joining the two", async () => {
    editions = { ub: [{ bookId: "en", formats: ["EBOOK"], language: null }, { bookId: "pt", formats: ["PHYSICAL"], language: "pt" }] };
    await replace();
    expect(library.changeUserBookBook).toHaveBeenCalledWith(USER, "ub", "pt", "tx");
    expect(savedEditions()).toEqual(["ub", [{ bookId: "pt", formats: ["PHYSICAL", "EBOOK"], language: "pt" }]]);
    expect(library.deleteUserBook).not.toHaveBeenCalled();
  });

  it("refuses the same edition, and another reader's entry", async () => {
    vi.mocked(lookupIsbn).mockResolvedValue({ found: "catalog", book: catalog("en") } as never);
    await expect(replace()).rejects.toThrow(ValidationError);
    entries = [];
    await expect(replace()).rejects.toThrow(NotFoundError);
    expect(library.changeUserBookBook).not.toHaveBeenCalled();
  });
});

describe("keeping several editions", () => {
  const both = [
    { bookId: "en", formats: ["EBOOK"], language: null },
    { bookId: "pt", formats: ["PHYSICAL"], language: null },
  ];

  it("adds one beside the main edition, with formats of its own", async () => {
    await add();
    expect(savedEditions()).toEqual(["ub", both]);
    expect(library.updateUserBookState).toHaveBeenCalledWith(USER, "ub", { status: "TO_READ", formats: ["EBOOK", "PHYSICAL"] }, "tx");
    expect(library.changeUserBookBook).not.toHaveBeenCalled();
    expect(replacedModel.createReplacedBook).not.toHaveBeenCalled();
  });

  it("can show the new one instead", async () => {
    rows.setEditions.mockImplementation((async (_user: string, id: string, list: typeof both) => {
      editions[id] = list;
    }) as never);
    await add({ main: true, keepEdits: false });
    expect(library.changeUserBookBook).toHaveBeenCalledWith(USER, "ub", "pt", "tx");
    expect(savedEditions()).toEqual(["ub", [both[1], both[0]]]);
    expect(library.clearOwnDetails).toHaveBeenCalledWith(USER, "ub", "tx");
  });

  it("takes in the entry the reader had for it, reads included", async () => {
    entries.push(entry("ub-pt", "pt", { status: "FINISHED", formats: ["AUDIO"] }));
    expect((await add()).userBookId).toBe("ub");
    expect(reads.moveReads).toHaveBeenCalledWith(USER, "ub-pt", "ub", "tx");
    expect(library.deleteUserBook).toHaveBeenCalledWith(USER, "ub-pt", "tx");
    expect(savedEditions()).toEqual(["ub", [both[0], { bookId: "pt", formats: ["AUDIO", "PHYSICAL"], language: null }]]);
  });

  it("refuses one it already has", async () => {
    editions = { ub: both };
    await expect(add()).rejects.toThrow("already has that edition");
    expect(rows.setEditions).not.toHaveBeenCalled();
  });

  it("sets an edition's formats and language, which the book's formats follow", async () => {
    editions = { ub: both };
    await service.updateEdition(USER, "ub", "pt", { formats: [], language: "pt" });
    expect(savedEditions()).toEqual(["ub", [both[0], { bookId: "pt", formats: [], language: "pt" }]]);
    expect(library.updateUserBookState).toHaveBeenCalledWith(USER, "ub", { status: "TO_READ", formats: ["EBOOK"] }, "tx");
  });

  it("removes one, never the main one", async () => {
    editions = { ub: both };
    await expect(service.removeEdition(USER, "ub", "en")).rejects.toThrow(ValidationError);
    await service.removeEdition(USER, "ub", "pt");
    expect(savedEditions()).toEqual(["ub", []]);
    expect(replacedModel.createReplacedBook).toHaveBeenCalledWith(USER, { userBookId: "ub", bookId: "pt", dedupeKey: "pt|author" }, "tx");
    await expect(service.removeEdition(USER, "ub", "other")).rejects.toThrow(NotFoundError);
  });

  it("switches the main one", async () => {
    editions = { ub: both };
    await service.makeMainEdition(USER, "ub", "pt", true);
    expect(library.changeUserBookBook).toHaveBeenCalledWith(USER, "ub", "pt", "tx");
    expect(library.clearOwnDetails).not.toHaveBeenCalled();
  });

  it("follows the book's own formats, when there's more than one", async () => {
    await service.syncEditions(USER, { id: "ub", bookId: "en" }, ["AUDIO"], "tx" as never);
    expect(rows.setEditions).not.toHaveBeenCalled();
    editions = { ub: both };
    await service.syncEditions(USER, { id: "ub", bookId: "en" }, ["AUDIO", "PHYSICAL"], "tx" as never);
    expect(savedEditions()).toEqual(["ub", [{ ...both[0], formats: ["AUDIO"] }, both[1]]]);
    await service.addEditionFormats(USER, "ub", "pt", ["EBOOK"], "tx" as never);
    expect(savedEditions()).toEqual(["ub", [both[0], { ...both[1], formats: ["PHYSICAL", "EBOOK"] }]]);
  });

  it("lists them with the reader's details on the main one", async () => {
    const mine = entry("ub", "en", { coverUrl: "mine.jpg", pageCount: 5 });
    expect(await service.listEditions(USER, mine as never)).toMatchObject([{ bookId: "en", main: true, coverUrl: "mine.jpg", pageCount: 5 }]);
    editions = { ub: [both[0], { ...both[1], language: "pt" }] };
    expect(await service.listEditions(USER, mine as never)).toMatchObject([
      { bookId: "en", main: true },
      { bookId: "pt", main: false, pageCount: 100, language: "pt", formats: ["PHYSICAL"] },
    ]);
  });
});

describe("previewEdition", () => {
  it("shows both sides, with and without the reader's own details", async () => {
    entries = [entry("ub", "en", { pageCount: 5, readThroughs: [{ outcome: null }] })];
    expect(await service.previewEdition(USER, "ub", ISBN)).toMatchObject({
      now: { title: "en", pageCount: "5" },
      next: { title: "pt", pageCount: "100", language: "pt" },
      nextWithEdits: { title: "pt", pageCount: "5" },
      hasEdits: true,
      reads: 1,
      merges: undefined,
      alreadyEdition: false,
    });
  });

  it("says what merging leaves", async () => {
    entries.push(entry("ub-pt", "pt", { status: "FINISHED", formats: ["AUDIO"] }));
    expect(await service.previewEdition(USER, "ub", ISBN)).toMatchObject({
      status: "FINISHED",
      formats: ["AUDIO", "EBOOK"],
      merges: { status: "FINISHED", repeated: 0 },
    });
  });

  it("knows an edition the book has, and refuses its own", async () => {
    editions = { ub: [{ bookId: "en", formats: [], language: null }, { bookId: "pt", formats: [], language: null }] };
    expect(await service.previewEdition(USER, "ub", ISBN)).toMatchObject({ alreadyEdition: true, merges: undefined });
    vi.mocked(lookupIsbn).mockResolvedValue({ found: "catalog", book: catalog("en") } as never);
    await expect(service.previewEdition(USER, "ub", ISBN)).rejects.toThrow(ValidationError);
  });

  it("looks a search result up by its record", async () => {
    const metadata = { source: "OPEN_LIBRARY", sourceId: "OL1M", title: "Nova", authors: [] } as const;
    vi.mocked(lookupById).mockResolvedValue(metadata as never);
    vi.mocked(findEdition).mockResolvedValue(null);
    const ref = { source: "OPEN_LIBRARY", sourceId: "OL1M" } as const;
    expect(await service.previewEdition(USER, "ub", ref)).toMatchObject({ next: { title: "Nova" } });
    vi.mocked(findOrCreateEdition).mockResolvedValue(catalog("new") as never);
    await service.saveEdition(USER, "ub", ref, { mode: "REPLACE", keepEdits: true });
    expect(findOrCreateEdition).toHaveBeenCalledWith(metadata, "en", "tx");
    vi.mocked(lookupById).mockResolvedValue(null);
    await expect(service.previewEdition(USER, "ub", ref)).rejects.toThrow(NotFoundError);
  });
});

describe("findReplacement", () => {
  it("gives the book in a replaced one's place, unless the reader has it again", async () => {
    vi.mocked(replacedModel.findReplacedBook).mockResolvedValue({ userBook: { bookId: "pt" } } as never);
    expect(await service.findReplacement(USER, { bookId: "old" }, "tx" as never)).toBe("pt");
    expect(await service.findReplacement(USER, { bookId: "en" }, "tx" as never)).toBeNull();
    expect(await service.findReplacement(USER, { bookId: null, dedupeKey: "k" }, "tx" as never)).toBe("pt");
  });
});
