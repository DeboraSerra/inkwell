import { describe, expect, it } from "vitest";
import { readBook, waitingBook } from "@/server/challenges/challenge-book.rules";
import type { ChallengeBookRow, ChallengeReadDates } from "@/types/challenges.type";

const day = (date: string) => new Date(`${date}T00:00:00Z`);
const row = (known: Partial<ChallengeBookRow> = {}): ChallengeBookRow => ({
  genreEdited: false,
  genre: null,
  tropeEdited: false,
  trope: null,
  tagsEdited: false,
  tags: [],
  authors: [],
  formats: ["EBOOK"],
  acquiredAt: day("2025-01-01"),
  acquiredAtPrecision: "DAY",
  book: { title: "Emma", authors: ["Jane Austen"], lengthCategory: "LONG", genres: [], tropes: [], tags: ["regency"] },
  readThroughs: [{ id: "r1", endedAt: day("2026-03-07") }],
  ...known,
});
const dates = (known: Partial<ChallengeReadDates> = {}) => ({
  id: "r1",
  startedAt: day("2026-03-01"),
  startedAtPrecision: "DAY" as const,
  endedAt: day("2026-03-07"),
  endedAtPrecision: "DAY" as const,
  ...known,
});

it("takes the reader's own tags and authors once edited, else the catalog's", () => {
  expect(waitingBook(row(), day("2026-01-01"))).toMatchObject({ title: "Emma", tags: ["regency"], authors: ["Jane Austen"], length: "LONG", formats: ["EBOOK"], read: null });
  expect(waitingBook(row({ tagsEdited: true, tags: [], authors: ["One", "Two"] }), day("2026-01-01"))).toMatchObject({ tags: [], authors: ["One", "Two"] });
});

describe("how long a book waited", () => {
  it("is until it was started, or until now", () => {
    expect(readBook(row(), dates()).daysOwned).toBe(424);
    expect(readBook(row(), dates({ startedAt: null })).daysOwned).toBe(430);
    expect(waitingBook(row(), day("2025-01-11")).daysOwned).toBe(10);
  });

  it("isn't guessed from a month or a year", () => {
    expect(waitingBook(row({ acquiredAtPrecision: "MONTH" }), day("2026-01-01")).daysOwned).toBeNull();
    expect(readBook(row(), dates({ startedAtPrecision: "YEAR", endedAtPrecision: "MONTH" }))).toMatchObject({ daysOwned: null, read: { days: null } });
    expect(waitingBook(row({ acquiredAt: null }), day("2026-01-01")).daysOwned).toBeNull();
  });
});

it("counts the days of a read, the first one too", () => {
  expect(readBook(row(), dates()).read).toEqual({ days: 7 });
  expect(readBook(row(), dates({ startedAt: day("2026-03-07") })).read).toEqual({ days: 1 });
  expect(readBook(row(), dates({ startedAt: null })).read).toEqual({ days: null });
});

it("is a reread only after another finished read", () => {
  const other = (endedAt: Date | null) => row({ readThroughs: [{ id: "r1", endedAt: day("2026-03-07") }, { id: "r0", endedAt }] });
  expect(readBook(row(), dates()).isReread).toBe(false);
  expect(readBook(other(day("2020-01-01")), dates()).isReread).toBe(true);
  expect(readBook(other(null), dates()).isReread).toBe(true);
  expect(readBook(other(day("2026-09-01")), dates()).isReread).toBe(false);
  expect(waitingBook(row({ readThroughs: [] }), day("2026-01-01")).isReread).toBe(false);
  expect(waitingBook(row(), day("2026-05-01")).isReread).toBe(true);
});
