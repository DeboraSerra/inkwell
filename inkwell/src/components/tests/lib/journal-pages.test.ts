import { describe, expect, it } from "vitest";
import { isPageOpen, JOURNAL_SECTIONS, journalPages, journalPath, openPage, shownSections } from "@/lib/journal-pages";

const built = (slug: string) => ({ slug, title: slug.toUpperCase(), isBuilt: true });
const pages = journalPages(2026, [built("list"), built("tbr")], { list: 3 });

describe("journalPath", () => {
  it("numbers only the pages after a section's first", () => {
    expect(journalPath(2026)).toBe("/journal/2026");
    expect(journalPath(2026, "tbr")).toBe("/journal/2026/tbr");
    expect(journalPath(2026, "tbr", 2)).toBe("/journal/2026/tbr/2");
  });
});

describe("shownSections", () => {
  it("has only what's built, and everything while developing", () => {
    expect(shownSections(false)).toEqual(JOURNAL_SECTIONS.filter(({ isBuilt }) => isBuilt));
    expect(shownSections(true)).toEqual(JOURNAL_SECTIONS);
    expect(new Set(JOURNAL_SECTIONS.map(({ slug }) => slug)).size).toBe(JOURNAL_SECTIONS.length);
  });
});

describe("journalPages", () => {
  it("has the contents first, then every page of each section", () => {
    expect(pages.map(({ title, path }) => [title, path])).toEqual([
      ["Contents", "/journal/2026"],
      ["LIST", "/journal/2026/list"],
      ["LIST, page 2", "/journal/2026/list/2"],
      ["LIST, page 3", "/journal/2026/list/3"],
      ["TBR", "/journal/2026/tbr"],
    ]);
  });
});

describe("isPageOpen", () => {
  it("is open on any page of its section, and the contents only on its own", () => {
    const [contents, list] = pages;
    expect(isPageOpen(list, "/journal/2026/list")).toBe(true);
    expect(isPageOpen(list, "/journal/2026/list/2")).toBe(true);
    expect(isPageOpen(list, "/journal/2026/listing")).toBe(false);
    expect(isPageOpen(contents, "/journal/2026")).toBe(true);
    expect(isPageOpen(contents, "/journal/2026/list")).toBe(false);
  });
});

describe("openPage", () => {
  it("finds the pages beside one, across sections", () => {
    const opened = openPage(pages, "/journal/2026/list/3");
    expect(opened?.previous?.path).toBe("/journal/2026/list/2");
    expect(opened?.next?.path).toBe("/journal/2026/tbr");
  });

  it("has nothing before the first page or after the last", () => {
    expect(openPage(pages, "/journal/2026")?.previous).toBeUndefined();
    expect(openPage(pages, "/journal/2026/tbr")?.next).toBeUndefined();
  });

  it.each(["/journal/2026/nope", "/journal/2026/list/1", "/journal/2026/list/4", "/journal/2026/list/02", "/journal/2026/list/2/2", "/journal/2025/list"])(
    "has no page at %s",
    (path) => {
      expect(openPage(pages, path)).toBeUndefined();
    },
  );
});
