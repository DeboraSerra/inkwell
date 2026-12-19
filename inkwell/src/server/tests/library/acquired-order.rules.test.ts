import { describe, expect, it } from "vitest";
import { sortByAcquired } from "@/server/library/acquired-order.rules";

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
const book = (id: string, added: string, acquired: string | null) => ({
  id,
  addedAt: at(added),
  acquiredAt: acquired ? at(acquired) : null,
});

const books = [
  book("old", "2024-05-01", "2018-03-01"),
  book("undated", "2021-06-01", null),
  book("new", "2019-01-01", "2023-02-01"),
  book("undated-recent", "2026-11-01", null),
];
const ids = (list: { id: string }[]) => list.map(({ id }) => id);

describe("sortByAcquired", () => {
  it("orders newest first by the acquired date, else the added date", () => {
    expect(ids(sortByAcquired(books, "desc"))).toEqual(["undated-recent", "new", "undated", "old"]);
  });

  it("orders oldest first the same way", () => {
    expect(ids(sortByAcquired(books, "asc"))).toEqual(["old", "undated", "new", "undated-recent"]);
  });

  it("breaks ties by newest added, then by id", () => {
    const tied = [
      book("b", "2020-01-01", "2022-01-01"),
      book("a", "2020-01-01", "2022-01-01"),
      book("later", "2021-01-01", "2022-01-01"),
      book("same-day", "2022-01-01", null),
    ];
    expect(ids(sortByAcquired(tied, "desc"))).toEqual(["same-day", "later", "a", "b"]);
    expect(ids(sortByAcquired(tied, "asc"))).toEqual(["same-day", "later", "a", "b"]);
  });

  it("leaves the list it was given as it was", () => {
    const copy = [...books];
    sortByAcquired(books, "desc");
    expect(books).toEqual(copy);
  });
});
