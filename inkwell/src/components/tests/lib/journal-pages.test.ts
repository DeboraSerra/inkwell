import { describe, expect, it } from "vitest";
import { isPageOpen, JOURNAL_SECTIONS, journalPages, journalPath, linesByPage, nearbyPages, openPage, shownSections, viewOf } from "@/lib/journal-pages";
import { TBR_VIEWS } from "@/lib/tbr-views";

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
  it("has the cover and the contents first, then every page of each section", () => {
    expect(pages.map(({ title, path }) => [title, path])).toEqual([
      ["Cover", "/journal/2026"],
      ["Contents", "/journal/2026/contents"],
      ["LIST", "/journal/2026/list"],
      ["LIST, page 2", "/journal/2026/list/2"],
      ["LIST, page 3", "/journal/2026/list/3"],
      ["TBR", "/journal/2026/tbr"],
    ]);
  });
});

it("names the pages a section always has, and has one of each view of the TBR", () => {
  const section = { ...built("tbr"), more: ["Ebook TBR"] };
  expect(journalPages(2026, [section]).slice(2).map(({ title, path }) => [title, path])).toEqual([
    ["TBR", "/journal/2026/tbr"],
    ["Ebook TBR", "/journal/2026/tbr/2"],
  ]);
  expect(JOURNAL_SECTIONS.find(({ slug }) => slug === "tbr")?.more).toHaveLength(TBR_VIEWS.length - 1);
});

describe("isPageOpen", () => {
  it("is open on any page of its section, and the cover only on its own", () => {
    const [cover, contents, list] = pages;
    expect(isPageOpen(list, "/journal/2026/list")).toBe(true);
    expect(isPageOpen(list, "/journal/2026/list/2")).toBe(true);
    expect(isPageOpen(list, "/journal/2026/listing")).toBe(false);
    expect(isPageOpen(cover, "/journal/2026")).toBe(true);
    expect(isPageOpen(cover, "/journal/2026/list")).toBe(false);
    expect(isPageOpen(contents, "/journal/2026/contents")).toBe(true);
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

describe("spreads", () => {
  // Cover, contents, list | list 2, list 3 | tbr
  const paths = (path: string) => {
    const opened = openPage(pages, path);
    return {
      spread: [opened?.spread.left?.path, opened?.spread.right?.path],
      beside: [opened?.besideSpread.previous?.path, opened?.besideSpread.next?.path],
    };
  };

  it("opens the same spread from either of its pages", () => {
    const first = {
      spread: ["/journal/2026/list", "/journal/2026/list/2"],
      beside: ["/journal/2026/contents", "/journal/2026/list/3"],
    };
    expect(paths("/journal/2026/list")).toEqual(first);
    expect(paths("/journal/2026/list/2")).toEqual(first);
    expect(paths("/journal/2026/tbr")).toEqual({ spread: ["/journal/2026/list/3", "/journal/2026/tbr"], beside: ["/journal/2026/list", undefined] });
  });

  it("has the cover and the contents alone on the right, and the last page when they're odd", () => {
    expect(paths("/journal/2026")).toEqual({ spread: [undefined, "/journal/2026"], beside: [undefined, "/journal/2026/contents"] });
    expect(paths("/journal/2026/contents")).toEqual({ spread: [undefined, "/journal/2026/contents"], beside: ["/journal/2026", "/journal/2026/list"] });
    const odd = pages.slice(0, 5);
    expect(openPage(odd, "/journal/2026/list/3")?.spread).toEqual({ left: odd[4], right: undefined });
  });

  it.each([[1, false], [2, true], [3, false]])("has the mosaic's key and squares face each other with %i pages of series: %s", (series, isFacing) => {
    const year = journalPages(2026, shownSections(false), { series, mosaic: 2 });
    const { spread } = openPage(year, "/journal/2026/mosaic") ?? {};
    expect(spread?.right?.path === "/journal/2026/mosaic/2").toBe(isFacing);
  });
});

describe("linesByPage", () => {
  it("starts another page only when a line doesn't fit", () => {
    expect(linesByPage([1, 2, 3], 3)).toEqual([[1, 2, 3]]);
    expect(linesByPage([1, 2, 3, 4], 3)).toEqual([[1, 2, 3], [4]]);
    expect(linesByPage([], 3)).toEqual([[]]);
  });
});

describe("nearbyPages", () => {
  const many = journalPages(2026, [built("list")], { list: 9 });
  const near = (index: number) => nearbyPages(many, many[index].path).map((page) => many.indexOf(page));

  it("has the spreads before and after, from either page of one", () => {
    expect(near(6)).toEqual([4, 5, 6, 7, 8, 9]);
    expect(near(7)).toEqual([4, 5, 6, 7, 8, 9]);
  });

  it("stops at the cover and at the last page", () => {
    expect(near(0)).toEqual([0, 1]);
    expect(near(1)).toEqual([0, 1, 2, 3]);
    expect(near(2)).toEqual([1, 2, 3, 4, 5]);
    expect(near(9)).toEqual([6, 7, 8, 9, 10]);
    expect(near(10)).toEqual([8, 9, 10]);
    expect(nearbyPages(many, "/journal/2026/nope")).toEqual([]);
  });
});

describe("viewOf", () => {
  const seen = (path: string, isWide: boolean) => {
    const view = viewOf(pages, path, isWide);
    return view && [view.place, view.left?.title, view.right?.title];
  };

  it("is a spread, the same from both of its pages, or the page by itself", () => {
    expect(seen("/journal/2026/list", true)).toEqual([2, "LIST", "LIST, page 2"]);
    expect(seen("/journal/2026/list/2", true)).toEqual([2, "LIST", "LIST, page 2"]);
    expect(seen("/journal/2026/list", false)).toEqual([2, undefined, "LIST"]);
  });

  it("has nothing beside the cover or the contents", () => {
    expect(seen("/journal/2026/contents", true)).toEqual([1, undefined, "Contents"]);
    expect(seen("/journal/2026", true)).toEqual([0, undefined, "Cover"]);
    expect(viewOf(pages, "/journal/2026", false)?.isCover).toBe(true);
    expect(viewOf(pages, "/journal/2026/nope", true)).toBeUndefined();
  });
});
