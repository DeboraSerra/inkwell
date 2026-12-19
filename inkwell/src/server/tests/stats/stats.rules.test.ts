import { describe, expect, it } from "vitest";
import { sortByLatestStart } from "@/server/stats/stats.rules";

const book = (id: string, added: string, started: string | null) => ({
  id,
  addedAt: new Date(added),
  startedAt: started ? new Date(started) : null,
});

describe("sortByLatestStart", () => {
  it("puts the most recently started first, then undated ones by newest added", () => {
    const sorted = sortByLatestStart([
      book("old-start", "2026-01-05", "2026-03-01"),
      book("no-start-old", "2025-01-01", null),
      book("new-start", "2024-01-01", "2026-11-01"),
      book("no-start-new", "2026-10-01", null),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual(["new-start", "old-start", "no-start-new", "no-start-old"]);
  });

  it("breaks a tie on the start by newest added, then by id", () => {
    const sorted = sortByLatestStart([
      book("b", "2026-01-01", "2026-05-01"),
      book("c", "2026-02-01", "2026-05-01"),
      book("a", "2026-01-01", "2026-05-01"),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual(["c", "a", "b"]);
  });

  it("doesn't change the list it's given", () => {
    const books = [book("a", "2026-01-01", null), book("b", "2026-02-01", null)];
    sortByLatestStart(books);
    expect(books.map(({ id }) => id)).toEqual(["a", "b"]);
  });
});
