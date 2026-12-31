import { describe, expect, it } from "vitest";
import { askedDetails, chosenDetails, mergeBook, ownDetailsFor } from "@/server/library/merge-choice.rules";
import type { MergeBook, MergeChoices, MergeSide } from "@/types/library.type";

const book = (overrides: Partial<MergeBook> = {}): MergeBook => ({
  title: "Book", subtitle: null, coverUrl: null, authors: ["A"], pageCount: null, audioMinutes: null, genre: null, trope: null, tags: [], ...overrides,
});
const all = (side: MergeSide): MergeChoices["details"] => ({
  coverUrl: side, authors: side, pageCount: side, audioMinutes: side, genre: side, trope: side, tags: side,
});

describe("askedDetails", () => {
  it("asks only about what both have and don't agree on", () => {
    const books = {
      this: book({ coverUrl: "a", pageCount: 100, genre: "Fantasy", tags: ["x"] }),
      other: book({ coverUrl: "b", pageCount: 100, trope: "Found Family", tags: ["x", "y"] }),
    };
    expect(askedDetails(books)).toEqual(["coverUrl", "tags"]);
  });
});

describe("chosenDetails", () => {
  const books = {
    this: book({ coverUrl: "a", pageCount: 100, genre: "Fantasy" }),
    other: book({ coverUrl: "b", pageCount: 200, trope: "Found Family", tags: ["y"], audioMinutes: 60 }),
  };

  it("takes each detail from the book chosen for it, and what only one has from that one", () => {
    expect(chosenDetails(books, { main: "this", details: { ...all("this"), coverUrl: "other" } })).toEqual({
      coverUrl: "b", authors: ["A"], pageCount: 100, audioMinutes: 60, genre: "Fantasy", trope: "Found Family", tags: ["y"],
    });
    expect(chosenDetails(books, { main: "other", details: all("other") })).toMatchObject({ pageCount: 200, genre: "Fantasy" });
  });
});

it("ownDetailsFor stores only what the main edition's book doesn't have", () => {
  const chosen = { ...book({ coverUrl: "b", pageCount: 100, authors: ["Ann Lee"] }) };
  expect(ownDetailsFor(chosen, { authors: ["Ann Lee"], pageCount: 100, coverUrl: "a" })).toEqual({
    authors: [], authorSearch: "", pageCount: null, coverUrl: "b",
  });
  const own = ownDetailsFor(chosen, { authors: [], pageCount: null, coverUrl: "b" });
  expect(own).toMatchObject({ authors: ["Ann Lee"], pageCount: 100, coverUrl: null });
  expect(own.authorSearch).toContain("ann lee");
});

it("mergeBook shows the reader's own details, and the language they set", () => {
  const row = {
    bookId: "b", authors: ["Mine"], pageCount: null, coverUrl: null, audioMinutes: 5,
    genre: { name: "Horror" }, genreEdited: true, trope: null, tropeEdited: true, tags: [], tagsEdited: false,
    book: {
      title: "T", subtitle: null, language: "en", publisher: null, publishedYear: 2001, isbn13: null, coverUrl: "c", authors: ["Theirs"], pageCount: 9,
      genres: [{ genre: { name: "Fantasy" }, source: "AI", createdAt: new Date(0) }],
      tropes: [{ trope: { name: "Heist" }, source: "AI", createdAt: new Date(0) }],
      tags: ["dark"],
    },
  };
  expect(mergeBook(row as never, [{ bookId: "b", formats: [], language: "pt" }])).toMatchObject({
    authors: ["Mine"], pageCount: 9, coverUrl: "c", genre: "Horror", trope: null, tags: ["dark"], language: "pt", publishedYear: 2001,
  });
  expect(mergeBook(row as never, []).language).toBe("en");
});
