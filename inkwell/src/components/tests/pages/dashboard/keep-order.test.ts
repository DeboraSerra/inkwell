import { describe, expect, it } from "vitest";
import { keepOrder } from "@/components/pages/dashboard/CurrentlyReading/keep-order";

const books = (ids: string) => [...ids].map((id) => ({ id }));

describe("keepOrder", () => {
  it.each([
    ["the same order when a book moved to the front", "abc", "cab", "abc"],
    ["a new book in its place", "abc", "adbc", "adbc"],
    ["a new book first", "abc", "dabc", "dabc"],
    ["a new book after the one it follows, wherever that is", "abc", "cdab", "abcd"],
    ["several new books", "a", "xyaz", "xyaz"],
    ["without the books that left", "abc", "ca", "ac"],
    ["every book when none was shown", "", "ab", "ab"],
    ["nothing with no books", "ab", "", ""],
  ])("is %s", (_name, shown, given, expected) => {
    expect(keepOrder(books(shown), books(given)).map(({ id }) => id).join("")).toBe(expected);
  });

  it("has the latest details of each book", () => {
    expect(keepOrder([{ id: "a", read: false }], [{ id: "a", read: true }])).toEqual([{ id: "a", read: true }]);
  });
});
