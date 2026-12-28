import { expect, it } from "vitest";
import { monthFavorites, withoutRereads } from "@/server/favorites/favorites.rules";

const book = (readId: string, id = readId) => ({ readId, id, title: id, coverUrl: null });
const months = [[book("r1"), book("r2")], [book("r3")], []].map((books, index) => ({ month: `2026-0${index + 1}`, books }));

it("has each month's pick, and the books to choose from", () => {
  const [january, february, march] = monthFavorites(months, [{ month: 1, readId: "r2" }]);
  expect(january).toEqual({ month: 1, pick: book("r2"), books: [book("r1"), book("r2")] });
  // One book still asks.
  expect(february).toEqual({ month: 2, pick: null, books: [book("r3")] });
  expect(march).toEqual({ month: 3, pick: null, books: [] });
});

it("asks again when the pick's read is gone or ends in another month", () => {
  expect(monthFavorites(months, [{ month: 1, readId: "r3" }, { month: 2, readId: "gone" }]).map(({ pick }) => pick)).toEqual([null, null, null]);
});

it("offers a book finished twice on the same date once, and keeps a pick of its second read", () => {
  const twice = [{ month: "2026-01", books: [book("r1", "dune"), book("r2", "dune")] }];
  const [january] = monthFavorites(twice, [{ month: 1, readId: "r2" }]);
  expect(january.books).toEqual([book("r1", "dune")]);
  expect(january.pick).toEqual(book("r2", "dune"));
});

it("leaves out rereads, from any year or with no date before them, but not a first read", () => {
  const day = (text: string) => new Date(text);
  const year = [
    { month: "2026-01", books: [book("first", "dune"), book("old", "emma"), book("undated", "circe")] },
    { month: "2026-02", books: [book("again", "dune"), book("only", "it")] },
  ];
  const reads = [
    { id: "first", userBookId: "dune", endedAt: day("2026-01-05") },
    { id: "again", userBookId: "dune", endedAt: day("2026-02-05") },
    { id: "e0", userBookId: "emma", endedAt: day("2019-01-01") },
    { id: "old", userBookId: "emma", endedAt: day("2026-01-09") },
    { id: "c0", userBookId: "circe", endedAt: null },
    { id: "undated", userBookId: "circe", endedAt: day("2026-01-10") },
    { id: "only", userBookId: "it", endedAt: day("2026-02-10") },
  ];
  expect(withoutRereads(year, reads).map(({ books }) => books.map(({ readId }) => readId))).toEqual([["first"], ["only"]]);
});
