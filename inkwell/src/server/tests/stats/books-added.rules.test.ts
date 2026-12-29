import { describe, expect, it } from "vitest";
import { booksAdded } from "@/server/stats/books-added.rules";
import type { OwnedBook } from "@/types/stats.type";

const book = (acquired: string | null, formats: OwnedBook["formats"] = ["EBOOK"], added = "2026-05-01"): OwnedBook => ({
  acquiredAt: acquired ? new Date(acquired) : null,
  addedAt: new Date(added),
  formats,
});

describe("booksAdded", () => {
  it("goes by when the reader got a book, and by when it was added if that isn't known", () => {
    const years = booksAdded([book("2024-12-31"), book("2024-01-01"), book(null), book(null, ["AUDIO"], "2025-02-01")], 2026);
    expect(years.map(({ year, total }) => [year, total])).toEqual([[2026, 1], [2025, 1], [2024, 2]]);
  });

  it("counts a book in several formats in each, and once in the total", () => {
    expect(booksAdded([book("2026-01-01", ["EBOOK", "PHYSICAL"]), book("2026-02-01", ["PHYSICAL"])], 2026)).toEqual([
      { year: 2026, total: 2, formats: { EBOOK: 1, PHYSICAL: 2, AUDIO: 0 } },
    ]);
  });

  it("leaves out the books not owned", () => {
    expect(booksAdded([book("2026-01-01", []), book("2025-01-01", [])], 2026)).toMatchObject([{ year: 2026, total: 0 }]);
  });

  it("keeps the notebook's year, and up to four before it with books, never later ones", () => {
    const books = [2017, 2018, 2019, 2021, 2022, 2024, 2026].map((year) => book(`${year}-06-01`));
    expect(booksAdded(books, 2025).map(({ year }) => year)).toEqual([2025, 2024, 2022, 2021, 2019]);
  });

  it("adds up to the books owned when there are five years or fewer", () => {
    const books = [book("2024-01-01"), book("2025-01-01", ["EBOOK", "AUDIO"]), book(null)];
    expect(booksAdded(books, 2026).reduce((sum, { total }) => sum + total, 0)).toBe(books.length);
  });
});
