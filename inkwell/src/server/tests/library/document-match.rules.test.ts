import { describe, expect, it } from "vitest";
import { dedupeKey } from "@/server/books/dedupe";
import { matchDocuments, titleSpellings } from "@/server/library/document-match.rules";

const doc = (title: string, authors: string[] = []) => ({ title, book: { title, dedupeKey: dedupeKey(title, authors) } });
const book = { title: "Fourth Wing", authors: ["Rebecca Yarros"] };
const closeTitles = (found: Parameters<typeof matchDocuments>[0], ...docs: ReturnType<typeof doc>[]) =>
  matchDocuments(found, docs).close.map(({ title }) => title);

describe("matchDocuments", () => {
  it("is sure of the same title and authors, over any close match", () => {
    const same = doc("Fourth Wing (The Empyrean Book 1)", ["Yarros, Rebecca"]);
    expect(matchDocuments(book, [doc("Fourth Wing"), same])).toEqual({ perfect: same, close: [] });
  });

  it.each([
    ["no author", doc("Fourth Wing")],
    ["another author", doc("Fourth Wing", ["Calibre"])],
    ["a file name", doc("Fourth_Wing-Rebecca_Yarros.pdf")],
    ["the author first", doc("Rebecca Yarros - Fourth Wing", ["Unknown"])],
  ])("asks about the same title with %s", (_label, document) => {
    const matches = matchDocuments(book, [document]);
    expect(matches.perfect).toBeUndefined();
    expect(matches.close).toEqual([document]);
  });

  it.each([
    "Astrid_Parker_Doesnt_Fail_-_Ashley_Herring_Blake",
    "Astrid_Parker_Doesn_t_Fail_-_Ashley_Herring_Blake",
    "Astrid_Parker_Doesn_39_t_Fail_-_Ashley_Herring_Blake",
    "Astrid Parker Doesn\u2019t Fail",
  ])("ignores how a file name writes an apostrophe: %s", (title) => {
    const document = doc(title, ["Ashley Herring Blake"]);
    const found = { title: "Astrid Parker Doesn't Fail", authors: ["Ashley Herring Blake"] };
    const { perfect, close } = matchDocuments(found, [document]);
    expect(perfect ?? close[0]).toBe(document);
    // The database has to find it first.
    expect(titleSpellings(found.title).some((spelling) => document.book.dedupeKey.includes(spelling))).toBe(true);
    expect(closeTitles({ ...found, title: "Iris Kelly Doesn't Date" }, document)).toEqual([]);
  });

  it.each([
    ["a series number", "Eclipse", undefined, "3_-_Eclipse_-_Stephenie_Meyer"],
    ["half a series number", "Life and Death", "Twilight Reimagined", "1_75_-_Life_And_Death_-_Stephenie_Meyer"],
    ["a copy's number", "Twilight", undefined, "Twilight-Stephenie-Meyer-1"],
  ])("ignores %s in a file name", (_label, title, subtitle, file) => {
    expect(closeTitles({ title, subtitle, authors: ["Stephenie Meyer"] }, doc(file, ["Stephenie Meyer"]))).toEqual([file]);
  });

  it("doesn't take a numbered sequel, or another book of the series, for a one-word title", () => {
    const dune = { title: "Dune", authors: ["Frank Herbert"] };
    expect(closeTitles(dune, doc("Dune 2 - Frank Herbert"), doc("2 - Dune Messiah - Frank Herbert"))).toEqual([]);
  });

  it("leaves other titles spelled one way", () => {
    expect(titleSpellings("The 39 Steps")).toEqual(["39 steps"]);
    expect(titleSpellings("Fourth Wing: A Novel")).toEqual(["fourth wing"]);
  });

  it("matches whole words only", () => {
    expect(closeTitles(book, doc("Fourth Wingspan"), doc("Iron Flame", ["Rebecca Yarros"]))).toEqual([]);
  });

  it("asks only about the document holding the subtitle, not the rest of the series", () => {
    const quinn = ["Julia Quinn"];
    const series = [
      doc("Bridgertons 1 - O Duque e Eu - Julia Quinn", quinn),
      doc("Bridgertons 2 - The Viscount Who Loved Me", quinn),
      doc("Bridgertons 8 - On The Way To The Wedding by julia quinn", quinn),
    ];
    const ninth = doc("Bridgertons 9 - The Bridgertons Happily Ever After", quinn);
    // Open Library has it both ways.
    for (const found of [
      { title: "The Bridgertons", subtitle: "Happily Ever After", authors: quinn },
      { title: "The Bridgertons: Happily Ever After", authors: quinn },
    ]) {
      expect(matchDocuments(found, [...series, ninth])).toEqual({ close: [ninth] });
      expect(matchDocuments(found, series)).toEqual({ close: [] });
    }
  });

  it("isn't sure of a title with another subtitle, which can be another book of the series", () => {
    const authors = ["J. R. R. Tolkien"];
    const found = { title: "The Lord of the Rings", subtitle: "The Two Towers", authors };
    const other = doc("The Lord of the Rings: The Return of the King", authors);
    const same = doc("The Lord of the Rings: The Two Towers", authors);
    expect(matchDocuments(found, [other]).perfect).toBeUndefined();
    expect(matchDocuments(found, [other, same])).toEqual({ perfect: same, close: [] });
  });

  it("still finds a document without the book's subtitle", () => {
    const found = { ...book, subtitle: "A Novel" };
    const same = doc("Fourth Wing", ["Rebecca Yarros"]);
    expect(matchDocuments(found, [same])).toEqual({ perfect: same, close: [] });
    expect(closeTitles(found, doc("Fourth Wing - Rebecca Yarros.epub"))).toEqual(["Fourth Wing - Rebecca Yarros.epub"]);
  });

  it("wants nothing but the author beside a one-word title", () => {
    const it_ = { title: "It", authors: ["Stephen King"] };
    expect(closeTitles(it_, doc("Get It Done"), doc("It - Stephen King"), doc("Stephen King, Before It"), doc("It"))).toEqual(["It - Stephen King", "It"]);
  });

  it("only asks when neither side has an author", () => {
    const notes = doc("My Notes");
    expect(matchDocuments({ title: "My Notes", authors: [] }, [notes])).toEqual({ close: [notes] });
  });

  it("matches nothing for a title with no words, and lists at most five", () => {
    expect(matchDocuments({ title: "???", authors: ["Ann Lee"] }, [doc("Fourth Wing")])).toEqual({ close: [] });
    const many = Array.from({ length: 8 }, (_, i) => doc(`Fourth Wing ${i}`));
    expect(matchDocuments(book, many).close).toHaveLength(5);
  });
});
