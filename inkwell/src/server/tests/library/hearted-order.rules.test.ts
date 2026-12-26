import { describe, expect, it } from "vitest";
import { heartedFirst } from "@/server/library/hearted-order.rules";

describe("heartedFirst", () => {
  it("puts hearted books first, each group in the order given", () => {
    const books = [
      { id: "a", hearted: false },
      { id: "b", hearted: true },
      { id: "c", hearted: false },
      { id: "d", hearted: true },
    ];
    expect(heartedFirst(books).map(({ id }) => id)).toEqual(["b", "d", "a", "c"]);
  });
});
