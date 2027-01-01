import { describe, expect, it } from "vitest";
import { languagesInUse } from "@/server/library/language-filter.rules";

const book = (language: string | null) => ({ book: { language }, editions: [] });

describe("languagesInUse", () => {
  it("lists each language once, by name, then no language", () => {
    expect(languagesInUse([book("pt"), book(null), book("en"), book("pt")])).toEqual(["en", "pt", "none"]);
  });

  it("counts every edition, the reader's language over the catalog's", () => {
    const editions = [
      { language: null, book: { language: "en" } },
      { language: "pt", book: { language: "es" } },
    ];
    expect(languagesInUse([{ book: { language: "en" }, editions }])).toEqual(["en", "pt"]);
  });

  it("has no language only when no edition has one", () => {
    const none = { language: null, book: { language: null } };
    expect(languagesInUse([{ book: { language: null }, editions: [none, { ...none, language: "fr" }] }])).toEqual(["fr"]);
    expect(languagesInUse([{ book: { language: null }, editions: [none] }])).toEqual(["none"]);
  });

  it("is empty for an empty library", () => {
    expect(languagesInUse([])).toEqual([]);
  });
});
