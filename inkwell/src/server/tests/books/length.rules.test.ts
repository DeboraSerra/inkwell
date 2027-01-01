import { describe, expect, it } from "vitest";
import { lengthFromPages } from "@/server/books/length.rules";

describe("lengthFromPages", () => {
  it.each([
    [null, null],
    [0, null],
    [1, "NOVELLA"],
    [149, "NOVELLA"],
    [150, "SHORT"],
    [249, "SHORT"],
    [250, "MEDIUM"],
    [500, "MEDIUM"],
    [501, "LONG"],
  ])("%s pages is %s", (pages, category) => {
    expect(lengthFromPages(pages)).toBe(category);
  });
});
