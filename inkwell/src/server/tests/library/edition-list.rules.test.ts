import { describe, expect, it } from "vitest";
import { addFormatsTo, allFormats, editionsOf, joinEditions, mainFirst, needsRows, swapEdition, withFormats } from "@/server/library/edition-list.rules";
import type { EntryEdition } from "@/types/library.type";

const en: EntryEdition = { bookId: "en", formats: ["PHYSICAL"], language: null };
const pt: EntryEdition = { bookId: "pt", formats: ["EBOOK", "PHYSICAL"], language: "pt" };

describe("the editions of an entry", () => {
  it("is the entry's own book until there are rows", () => {
    expect(editionsOf({ bookId: "en", formats: ["AUDIO"] }, [])).toEqual([{ bookId: "en", formats: ["AUDIO"], language: null }]);
    expect(editionsOf({ bookId: "en", formats: ["AUDIO"] }, [en, pt])).toEqual([en, pt]);
  });

  it("needs rows only for a second edition or a language", () => {
    expect(needsRows([en])).toBe(false);
    expect(needsRows([pt])).toBe(true);
    expect(needsRows([en, { ...pt, language: null }])).toBe(true);
  });

  it("has the formats of all of them, once each", () => {
    expect(allFormats([en, pt])).toEqual(["PHYSICAL", "EBOOK"]);
  });
});

describe("withFormats", () => {
  it("takes a format off every edition", () => {
    expect(withFormats([en, pt], "en", ["EBOOK"])).toEqual([{ ...en, formats: [] }, { ...pt, formats: ["EBOOK"] }]);
  });

  it("gives a new format to the main edition", () => {
    expect(withFormats([en, pt], "en", ["PHYSICAL", "EBOOK", "AUDIO"])).toEqual([{ ...en, formats: ["PHYSICAL", "AUDIO"] }, pt]);
  });
});

describe("swapping and joining", () => {
  it("puts an edition in another's place, with its formats and not its language", () => {
    expect(swapEdition([en, pt], "pt", "es")).toEqual([en, { bookId: "es", formats: pt.formats, language: null }]);
  });

  it("joins the two when the new one is there already", () => {
    expect(swapEdition([en, pt], "en", "pt")).toEqual([{ ...pt, formats: ["EBOOK", "PHYSICAL"] }]);
  });

  it("joins two lists, an edition in both once", () => {
    expect(joinEditions([en], [pt, { ...en, formats: ["AUDIO"] }])).toEqual([{ ...en, formats: ["PHYSICAL", "AUDIO"] }, pt]);
  });

  it("adds formats to one edition and moves the main one first", () => {
    expect(addFormatsTo([en, pt], "en", ["EBOOK"])[0].formats).toEqual(["PHYSICAL", "EBOOK"]);
    expect(mainFirst([en, pt], "pt")).toEqual([pt, en]);
  });
});
