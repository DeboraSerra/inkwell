import { describe, expect, it } from "vitest";
import { yearNumbers } from "@/server/stats/year-numbers.rules";
import type { NumberedRead } from "@/types/stats.type";

const read = (id: string, endedAt: string, fields: Partial<NumberedRead> = {}): NumberedRead => {
  const own = { id, endedAt: new Date(endedAt) };
  return { ...own, endedAtPrecision: "DAY", book: { id: `book-${id}`, title: id, coverUrl: null }, pageCount: 100, formats: ["EBOOK"], finished: [own], ...fields };
};
const none = { books: 0, pages: 0, rereads: 0, ebooks: 0, audiobooks: 0, physical: 0, missing: [] };

describe("yearNumbers", () => {
  it("counts each month and the year", () => {
    const { months, undated, total } = yearNumbers([read("a", "2026-01-01"), read("b", "2026-01-31", { pageCount: 250, formats: ["AUDIO"] }), read("c", "2026-12-31", { formats: [] })]);
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ books: 2, pages: 350, rereads: 0, ebooks: 1, audiobooks: 1, physical: 0, missing: [] });
    expect(months[1]).toEqual(none);
    expect(months[11]).toEqual({ ...none, books: 1, pages: 100 });
    expect(undated).toBeNull();
    expect(total).toEqual({ books: 3, pages: 450, rereads: 0, ebooks: 1, audiobooks: 1, physical: 0, missing: [] });
  });

  it("counts a reread again, whether it was first read this year or before, and not the first", () => {
    const [first, again] = [{ id: "a", endedAt: new Date("2026-02-01") }, { id: "b", endedAt: new Date("2026-03-01") }];
    const old = { id: "x", endedAt: new Date("2020-01-01") };
    const { months, total } = yearNumbers([
      read("a", "2026-02-01", { finished: [first, again] }),
      read("b", "2026-03-01", { finished: [first, again] }),
      read("c", "2026-03-05", { finished: [old, { id: "c", endedAt: new Date("2026-03-05") }] }),
    ]);
    expect([months[1].rereads, months[2].rereads]).toEqual([0, 2]);
    expect(total).toMatchObject({ books: 3, pages: 300, rereads: 2 });
  });

  it("counts a book in several formats in each", () => {
    const { total } = yearNumbers([read("a", "2026-02-01", { formats: ["EBOOK", "PHYSICAL", "AUDIO"] })]);
    expect(total).toMatchObject({ books: 1, ebooks: 1, audiobooks: 1, physical: 1 });
  });

  it("keeps those with only a year out of the months, and in the total", () => {
    const { months, undated, total } = yearNumbers([read("a", "2026-01-01", { endedAtPrecision: "YEAR" }), read("b", "2026-01-01", { endedAtPrecision: "MONTH" })]);
    expect(months[0].books).toBe(1);
    expect(undated).toMatchObject({ books: 1, pages: 100 });
    expect(total.books).toBe(2);
  });

  it("lists once the books with no page count, in the year and in each month", () => {
    const book = { id: "u1", title: "Dune", coverUrl: null };
    const { months, total } = yearNumbers([read("a", "2026-01-01", { book, pageCount: null }), read("b", "2026-05-01", { book, pageCount: null }), read("c", "2026-05-01")]);
    expect(total.missing).toEqual([book]);
    expect(months.map(({ missing }) => missing.length)).toEqual([1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(total).toMatchObject({ books: 3, pages: 100 });
  });
});
