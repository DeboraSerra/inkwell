import { beforeEach, describe, expect, it, vi } from "vitest";
import { findTopicIds } from "@/server/books/book.service";
import { NotFoundError, ValidationError } from "@/server/errors";
import * as editionModel from "@/server/library/book-edition.model";
import * as libraryModel from "@/server/library/library.model";
import * as readModel from "@/server/library/read-through.model";
import { moveSeriesBook } from "@/server/series/tracked-series.model";
import { recordTbrChanges } from "@/server/tbr/tbr.service";
import type { MergeChoices, MergeSide } from "@/types/library.type";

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

const service = await import("@/server/library/merge.service");
const library = vi.mocked(libraryModel);
const rows = vi.mocked(editionModel);
const reads = vi.mocked(readModel);

const USER = "user-1";
const day = (value: string) => new Date(`${value}T00:00:00Z`);
const read = (outcome: string | null, endedAt: Date | null = null) => ({
  outcome, startedAt: null, startedAtPrecision: "DAY", endedAt, endedAtPrecision: "DAY",
});
const entry = (id: string, bookId: string, overrides = {}, book = {}) => ({
  id, bookId, status: "TO_READ", formats: ["EBOOK"], authors: [], authorSearch: "", pageCount: null, coverUrl: null, publisher: null, audioMinutes: null,
  acquiredAt: null, acquiredAtPrecision: "DAY", trackBy: null, hearted: false,
  genre: null, genreId: null, genreEdited: false, trope: null, tropeId: null, tropeEdited: false, tags: [], tagsEdited: false, tagSearch: "",
  book: {
    id: bookId, ownerId: null, title: bookId, subtitle: null, authors: ["Author"], coverUrl: `${bookId}.jpg`, pageCount: 100,
    publishedYear: null, publisher: null, guessedPublisher: null, language: null, isbn13: null, genres: [], tropes: [], tags: [], ...book,
  },
  readThroughs: [], ...overrides,
});
const choices = (main: MergeSide, details: Partial<MergeChoices["details"]> = {}): MergeChoices => ({
  main,
  details: { coverUrl: main, authors: main, pageCount: main, audioMinutes: main, genre: main, trope: main, tags: main, ...details },
});

let entries: ReturnType<typeof entry>[] = [];
let editions: Record<string, { bookId: string; formats: string[]; language: string | null }[]> = {};

beforeEach(() => {
  vi.resetAllMocks();
  entries = [entry("ub", "en"), entry("ub-pt", "pt", { formats: ["PHYSICAL"] }, { pageCount: 200 })];
  editions = {};
  library.findUserBookWithCatalog.mockImplementation((async (user: string, id: string) =>
    user === USER ? (entries.find((e) => e.id === id) ?? null) : null) as never);
  rows.findEditions.mockImplementation((async (_user: string, id: string) => editions[id] ?? []) as never);
  reads.findChangeableReads.mockResolvedValue([]);
  vi.mocked(findTopicIds).mockImplementation(async ({ genre, trope }) => ({ genreId: genre && `id-${genre}`, tropeId: trope && `id-${trope}` }));
});

const merged = () => library.updateMergedUserBook.mock.calls[0];

describe("mergeBooks", () => {
  it.each([
    ["this", "Mine"],
    ["other", null],
  ] as const)("keeps the reader's publisher of the main edition only: %s", async (main, publisher) => {
    entries = [entry("ub", "en", { publisher: "Mine" }), entry("ub-pt", "pt")];
    await service.mergeBooks(USER, "ub", "ub-pt", choices(main));
    expect(merged()[2]).toMatchObject({ publisher });
  });

  it("makes one entry with both editions, and what was recorded on both", async () => {
    entries[1].status = "FINISHED";
    await service.mergeBooks(USER, "ub", "ub-pt", choices("this"));
    expect(library.lockUserBooks).toHaveBeenCalledWith(USER, ["ub", "ub-pt"], "tx");
    expect(reads.moveReads).toHaveBeenCalledWith(USER, "ub-pt", "ub", "tx");
    expect(moveSeriesBook).toHaveBeenCalledWith(USER, "ub-pt", "ub", "tx");
    expect(library.deleteUserBook).toHaveBeenCalledWith(USER, "ub-pt", "tx");
    expect(rows.setEditions).toHaveBeenCalledWith(
      USER, "ub", [{ bookId: "en", formats: ["EBOOK"], language: null }, { bookId: "pt", formats: ["PHYSICAL"], language: null }], "tx",
    );
    expect(merged().slice(0, 3)).toEqual([USER, "ub", expect.objectContaining({ status: "FINISHED", formats: ["EBOOK", "PHYSICAL"], pageCount: null, coverUrl: null })]);
    expect(library.changeUserBookBook).not.toHaveBeenCalled();
    const [, changes] = vi.mocked(recordTbrChanges).mock.calls[0];
    expect(changes.map(({ userBookId, after }) => [userBookId, after?.status ?? null])).toEqual([["ub-pt", null], ["ub", "FINISHED"]]);
  });

  it("can make the other the main edition, once its entry is gone", async () => {
    await service.mergeBooks(USER, "ub", "ub-pt", choices("other", { coverUrl: "this" }));
    expect(library.changeUserBookBook).toHaveBeenCalledWith(USER, "ub", "pt", "tx");
    expect(library.deleteUserBook.mock.invocationCallOrder[0]).toBeLessThan(library.changeUserBookBook.mock.invocationCallOrder[0]);
    expect(rows.setEditions.mock.calls[0][2].map(({ bookId }) => bookId)).toEqual(["pt", "en"]);
    // The pages are the main one's already; the cover isn't.
    expect(merged()[2]).toMatchObject({ pageCount: null, coverUrl: "en.jpg" });
  });

  it("keeps the genre, trope and tags chosen, from the reader or the catalog", async () => {
    entries[1] = entry("ub-pt", "pt", { trope: { name: "Heist" }, tropeEdited: true, audioMinutes: 60 }, {
      genres: [{ genre: { name: "Horror" }, source: "AI", createdAt: day("2026-01-01") }], tags: ["dark"],
    });
    await service.mergeBooks(USER, "ub", "ub-pt", choices("this"));
    expect(merged()[2]).toMatchObject({
      genreId: "id-Horror", genreEdited: true, tropeId: "id-Heist", tropeEdited: true, tags: ["dark"], tagsEdited: true, audioMinutes: 60,
    });
  });

  it("joins two reads still going", async () => {
    const start = { startedAt: null, startedAtPrecision: "DAY" };
    reads.findChangeableReads.mockResolvedValue([
      { id: "r-en", userBookId: "ub", ...start },
      { id: "r-pt", userBookId: "ub-pt", ...start },
    ] as never);
    await service.mergeBooks(USER, "ub", "ub-pt", choices("this"));
    expect(reads.joinReads).toHaveBeenCalledWith(USER, "r-pt", "r-en", "tx");
  });

  it("keeps the editions each had", async () => {
    editions = { "ub-pt": [{ bookId: "pt", formats: ["PHYSICAL"], language: "pt" }, { bookId: "es", formats: ["AUDIO"], language: "es" }] };
    await service.mergeBooks(USER, "ub", "ub-pt", choices("this"));
    expect(rows.setEditions.mock.calls[0][2].map(({ bookId, language }) => [bookId, language])).toEqual([["en", null], ["pt", "pt"], ["es", "es"]]);
  });

  it("refuses the same book, and another reader's", async () => {
    await expect(service.mergeBooks(USER, "ub", "ub", choices("this"))).rejects.toThrow(ValidationError);
    await expect(service.mergeBooks(USER, "ub", "gone", choices("this"))).rejects.toThrow(NotFoundError);
    await expect(service.mergeBooks("user-2", "ub", "ub-pt", choices("this"))).rejects.toThrow(NotFoundError);
    expect(library.deleteUserBook).not.toHaveBeenCalled();
    expect(library.updateMergedUserBook).not.toHaveBeenCalled();
  });
});

describe("previewMerge", () => {
  it("has both books, what to choose, and what they become", async () => {
    entries[0].readThroughs = [read(null), read("FINISHED", day("2025-01-01"))] as never;
    entries[0].status = "READING";
    entries[1].readThroughs = [read(null), read("FINISHED", day("2025-01-01"))] as never;
    expect(await service.previewMerge(USER, "ub", "ub-pt")).toMatchObject({
      books: { this: { title: "en" }, other: { title: "pt" } },
      asked: ["coverUrl", "pageCount"],
      status: "READING", formats: ["EBOOK", "PHYSICAL"], reads: 3, joinsReads: true, repeated: 1,
    });
  });

  it("counts none when neither was read", async () => {
    expect(await service.previewMerge(USER, "ub", "ub-pt")).toMatchObject({ reads: 0, joinsReads: false, repeated: 0 });
  });
});
