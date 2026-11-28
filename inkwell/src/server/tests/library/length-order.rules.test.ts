import { describe, expect, it } from "vitest";
import { sortByLength } from "@/server/library/length-order.rules";

const book = (id: string, own: number | null, catalog: number | null, added = "2024-01-01") => ({
  id,
  addedAt: new Date(`${added}T00:00:00Z`),
  pageCount: own,
  book: { pageCount: catalog },
});
const ids = (books: ReturnType<typeof book>[], direction: "asc" | "desc") =>
  sortByLength(books, direction).map(({ id }) => id);

describe("sortByLength", () => {
  const books = [book("300", null, 300), book("none", null, null), book("100", null, 100), book("500", null, 500)];

  it("orders shortest first", () => {
    expect(ids(books, "asc")).toEqual(["100", "300", "500", "none"]);
  });

  it("orders longest first, still with unknown lengths last", () => {
    expect(ids(books, "desc")).toEqual(["500", "300", "100", "none"]);
  });

  it("uses the reader's page count over the catalog's", () => {
    expect(ids([book("catalog", null, 200), book("edited", 50, 900)], "asc")).toEqual(["edited", "catalog"]);
  });

  it("puts ties and unknown lengths newest added first", () => {
    const tied = [book("old", null, 200, "2020-01-01"), book("new", null, 200, "2025-01-01")];
    expect(ids(tied, "asc")).toEqual(["new", "old"]);
    const unknown = [book("old", null, null, "2020-01-01"), book("new", null, null, "2025-01-01")];
    expect(ids(unknown, "desc")).toEqual(["new", "old"]);
  });
});
