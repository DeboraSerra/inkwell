import { beforeEach, describe, expect, it, vi } from "vitest";
import * as librarianModel from "@/server/librarian/librarian.model";
import { getTbrTraits, listDiceBooks, pickAnyBook, pickByAnswers, rollDice } from "@/server/librarian/librarian.service";
import { getBookDetails } from "@/server/library/library.service";

vi.mock("@/server/librarian/librarian.model");
vi.mock("@/server/library/library.service", () => ({ getBookDetails: vi.fn() }));
const model = vi.mocked(librarianModel);

const shown = {
  id: "b",
  title: "Emma",
  authors: ["Jane Austen"],
  coverUrl: null,
  formats: ["EBOOK"],
  genre: "Romance",
  trope: null,
  pageCount: null,
  audioMinutes: null,
  lengthCategory: "MEDIUM",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBookDetails).mockResolvedValue({ ...shown, description: "Not sent", tags: ["regency"] } as never);
});

describe("librarian.service", () => {
  // The reader made "b" a Fantasy; the catalog says Romance for both.
  const row = (id: string, fields = {}) => ({
    id,
    formats: ["EBOOK"],
    authors: [],
    genre: null,
    genreEdited: false,
    trope: null,
    tropeEdited: false,
    tags: [],
    tagsEdited: false,
    book: {
      title: id,
      authors: [`Author ${id}`],
      lengthCategory: "MEDIUM",
      tags: null,
      genres: [{ source: "AI", createdAt: new Date(0), genre: { name: "Romance" } }],
      tropes: [],
    },
    ...fields,
  });
  const tbr = [row("a"), row("b", { genre: { name: "Fantasy" }, genreEdited: true })];

  it("gives the questions the genres the reader sees", async () => {
    model.listTbrBooks.mockResolvedValue(tbr as never);
    const traits = await getTbrTraits("user-1");
    expect(traits.map(({ genre }) => genre)).toEqual([["Romance"], ["Fantasy"]]);
    expect(traits[0].series).toEqual(["STANDALONE"]);
    expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
  });

  it("picks by the reader's answers, with what doesn't match", async () => {
    model.listTbrBooks.mockResolvedValue(tbr as never);
    await expect(pickByAnswers("user-1", { genre: "Fantasy", length: "LONG" }, [])).resolves.toEqual({
      book: shown,
      startedOver: false,
      missed: ["length"],
    });
    expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
    expect(getBookDetails).toHaveBeenCalledWith("user-1", "b");
    model.listTbrBooks.mockResolvedValue([]);
    await expect(pickByAnswers("user-1", {}, [])).resolves.toEqual({});
  });

  it("picks a book of the reader's TBR, with only what the page shows", async () => {
    model.listTbrIds.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    await expect(pickAnyBook("user-1", ["a"])).resolves.toEqual({ book: shown, startedOver: false });
    expect(model.listTbrIds).toHaveBeenCalledWith("user-1");
    expect(getBookDetails).toHaveBeenCalledWith("user-1", "b");
  });

  it("gives no book when the TBR is empty", async () => {
    model.listTbrIds.mockResolvedValue([]);
    await expect(pickAnyBook("user-1", [])).resolves.toEqual({});
    expect(getBookDetails).not.toHaveBeenCalled();
  });
});

describe("the dice", () => {
  it("lists the TBR with the reader's own authors and cover first", async () => {
    model.listTbrCovers.mockResolvedValue([
      { id: "a", authors: [], coverUrl: null, book: { title: "Emma", authors: ["Jane Austen"], coverUrl: "https://c/1" } },
      { id: "b", authors: ["Me"], coverUrl: "https://c/2", book: { title: "It", authors: ["King"], coverUrl: "https://c/3" } },
    ] as never);
    await expect(listDiceBooks("user-1")).resolves.toEqual([
      { id: "a", title: "Emma", authors: ["Jane Austen"], coverUrl: "https://c/1" },
      { id: "b", title: "It", authors: ["Me"], coverUrl: "https://c/2" },
    ]);
    expect(model.listTbrCovers).toHaveBeenCalledWith("user-1");
  });

  it("gives the book of the last number rolled", async () => {
    model.listTbrIds.mockResolvedValue([{ id: "a" }, { id: "b" }, { id: "c" }]);
    const { book, rolls = [] } = await rollDice("user-1", ["c", "a"]);
    expect(model.listTbrIds).toHaveBeenCalledWith("user-1");
    expect(book).toEqual(shown);
    expect(getBookDetails).toHaveBeenCalledWith("user-1", ["c", "a"][(rolls.at(-1) ?? 0) - 1]);
  });

  it("refuses a book that isn't on the reader's TBR", async () => {
    model.listTbrIds.mockResolvedValue([{ id: "a" }]);
    await expect(rollDice("user-1", ["a", "b"])).rejects.toThrow("aren't on your TBR");
    expect(getBookDetails).not.toHaveBeenCalled();
  });
});
