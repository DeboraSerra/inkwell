import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadOutcome } from "@/generated/prisma/enums";
import { getYearGoals } from "@/server/goals/goal.service";
import * as statsModel from "@/server/stats/stats.model";
import { findUserById } from "@/server/auth/user.model";
import { getAuthorBreakdown, getBestStreak, getBooksAdded, getDashboardYears, getFinishedByMonth, getFinishedCount, getFinishedYears, getFirstLogYear, getFormatBreakdown, getGenreBreakdown, getJournalYears, getMosaic, getPageTotal, getReadingMonth, getReadingStreak, getRecentProgress, getThenVsNow, getYearRecords, getYearNumbers, getYearProgress, listCurrentlyReading } from "@/server/stats/stats.service";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/stats/stats.model");
vi.mock("@/server/goals/goal.service");
const model = vi.mocked(statsModel);

type Row = Awaited<ReturnType<typeof statsModel.listReadingBooks>>[number];
type Read = Row["readThroughs"][number];

const read = (fields: Partial<Read>): Read => ({
  outcome: null,
  startedAt: null,
  endedAt: null,
  createdAt: new Date("2026-01-01"),
  sessions: [],
  ...fields,
});
const row = (id: string, fields: Partial<Row> = {}): Row => ({
  id,
  addedAt: new Date("2026-01-01"),
  authors: [],
  coverUrl: null,
  formats: [],
  pageCount: null,
  audioMinutes: null,
  trackBy: null,
  book: { title: `Title ${id}`, authors: ["Catalog Author"], coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg", pageCount: 320 },
  readThroughs: [],
  ...fields,
});

beforeEach(() => vi.clearAllMocks());

describe("listCurrentlyReading", () => {
  it("orders by the current read's start, not an earlier read's", async () => {
    model.listReadingBooks.mockResolvedValue([
      row("reread", {
        readThroughs: [
          read({ outcome: ReadOutcome.FINISHED, startedAt: new Date("2026-10-01"), endedAt: new Date("2026-10-20") }),
          read({ startedAt: new Date("2026-02-01") }),
        ],
      }),
      row("recent", { readThroughs: [read({ startedAt: new Date("2026-06-01") })] }),
      row("undated", { addedAt: new Date("2026-11-01"), readThroughs: [read({})] }),
    ]);
    const { books, total } = await listCurrentlyReading("user-1");
    expect(model.listReadingBooks).toHaveBeenCalledWith("user-1");
    expect(books.map(({ id }) => id)).toEqual(["recent", "reread", "undated"]);
    expect(total).toBe(3);
  });

  it("shows the reader's details over the catalog's", async () => {
    model.listReadingBooks.mockResolvedValue([
      row("mine", { authors: ["My Author"], coverUrl: "https://example.com/c.jpg" }),
      row("catalog"),
    ]);
    const { books } = await listCurrentlyReading("user-1");
    expect(books.find(({ id }) => id === "mine")).toMatchObject({
      title: "Title mine",
      authors: ["My Author"],
      coverUrl: "https://example.com/c.jpg",
    });
    expect(books.find(({ id }) => id === "catalog")).toMatchObject({
      authors: ["Catalog Author"],
      coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
    });
  });

  it("has the current read's progress only, and the length it's out of", async () => {
    const progress = { percent: 25, date: new Date("2026-12-26T00:00:00Z") };
    model.listReadingBooks.mockResolvedValue([
      row("now", { formats: ["EBOOK"], trackBy: "PERCENT", readThroughs: [read({ sessions: [progress] })] }),
      row("reread", {
        pageCount: 300,
        readThroughs: [read({ createdAt: new Date("2026-05-01") }), read({ outcome: ReadOutcome.FINISHED, sessions: [progress] })],
      }),
      row("closed", { readThroughs: [read({ outcome: ReadOutcome.FINISHED, sessions: [progress] })] }),
    ]);
    const { books } = await listCurrentlyReading("user-1");
    const byId = Object.fromEntries(books.map((book) => [book.id, book]));
    expect(byId.now).toMatchObject({ formats: ["EBOOK"], pageCount: 320, trackBy: "PERCENT", progress: 25, lastReadOn: "2026-12-26" });
    expect(byId.reread).toMatchObject({ pageCount: 300, progress: null, lastReadOn: null });
    expect(byId.closed.progress).toBeNull();
  });

  it("shows at most six, counting them all", async () => {
    model.listReadingBooks.mockResolvedValue(Array.from({ length: 8 }, (_, index) => row(`b${index}`)));
    const { books, total } = await listCurrentlyReading("user-1");
    expect(books).toHaveLength(6);
    expect(total).toBe(8);
  });
});

describe("getReadingStreak", () => {
  it("is the reader's latest run of days", async () => {
    model.listReadingDays.mockResolvedValue(["2026-12-26", "2026-12-25", "2026-12-20"].map((day) => ({ date: new Date(day) })) as never);
    await expect(getReadingStreak("user-1")).resolves.toEqual({
      lastDay: "2026-12-26",
      length: 2,
      days: ["2026-12-26", "2026-12-25", "2026-12-20"],
    });
    expect(model.listReadingDays).toHaveBeenCalledWith("user-1");
  });
});

it("getBestStreak is this reader's, in the year", async () => {
  model.listReadingDays.mockResolvedValue(["2026-12-26", "2025-03-02", "2025-03-01"].map((day) => ({ date: new Date(day) })) as never);
  await expect(getBestStreak("user-1", 2025)).resolves.toBe(2);
  expect(model.listReadingDays).toHaveBeenCalledWith("user-1");
});

describe("getDashboardYears", () => {
  it("starts at the reader's first finished book, or this year without one", async () => {
    model.findFirstFinished.mockResolvedValueOnce({ endedAt: new Date("2024-03-01") }).mockResolvedValueOnce(null);
    const now = new Date("2026-06-01");
    await expect(getDashboardYears("user-1", now)).resolves.toEqual([2026, 2025, 2024]);
    await expect(getDashboardYears("user-1", now)).resolves.toEqual([2026]);
    expect(model.findFirstFinished).toHaveBeenCalledWith("user-1");
  });
});

describe("getJournalYears", () => {
  it("has the years this reader finished a book in", async () => {
    model.listFinishedDates.mockResolvedValueOnce([{ endedAt: new Date("2024-01-02"), endedAtPrecision: "DAY" }]);
    await expect(getJournalYears("user-1", new Date("2026-06-01"))).resolves.toEqual([2024, 2026]);
    expect(model.listFinishedDates).toHaveBeenCalledWith("user-1");
  });
});

describe("getFirstLogYear", () => {
  it("is the reader's first finished book's, or this year without one", async () => {
    model.findFirstFinished.mockResolvedValueOnce({ endedAt: new Date("2024-03-01") }).mockResolvedValueOnce(null);
    const now = new Date("2026-06-01");
    await expect(getFirstLogYear("user-1", now)).resolves.toBe(2024);
    await expect(getFirstLogYear("user-1", now)).resolves.toBe(2026);
    expect(model.findFirstFinished).toHaveBeenCalledWith("user-1");
  });
});

describe("getYearProgress", () => {
  it("counts a year's finished reads, with its goals", async () => {
    const goals = { year: 24, month: null, day: 10 };
    model.countFinishedReads.mockResolvedValue(11);
    vi.mocked(getYearGoals).mockResolvedValue(goals);
    await expect(getYearProgress("user-1", 2026)).resolves.toEqual({ year: 2026, finished: 11, goals });
    expect(model.countFinishedReads).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
    expect(getYearGoals).toHaveBeenCalledWith("user-1", 2026);
  });
});

describe("getRecentProgress", () => {
  it("adds up what was read across books on the latest days, and each month's finished books", async () => {
    const userBook = { id: "d", coverUrl: null, book: { title: "Dune", coverUrl: null } };
    model.listFinishedReads.mockResolvedValue([{ id: "r1", endedAt: new Date("2026-12-16"), userBook }]);
    const at = (readThroughId: string, day: string, percent: number) => ({ readThroughId, date: new Date(day), percent, createdAt: new Date(day) });
    model.listSessionsOfReadsSince.mockResolvedValue([
      at("a", "2026-12-20", 30.3),
      at("a", "2026-12-26", 40.3),
      at("b", "2026-12-25", 7.5),
      at("b", "2026-12-26", 13.4),
      // Marked as read, with no progress.
      at("c", "2026-12-26", 0),
    ]);
    const { months, days } = await getRecentProgress("user-1", new Date("2026-12-26T10:00:00Z"));
    expect(model.listSessionsOfReadsSince).toHaveBeenCalledWith("user-1", new Date("2026-12-25"));
    expect(days).toEqual({ "2026-12-26": 15, "2026-12-25": 7 });
    expect(months["2026-12"]).toBe(1);
    expect(months["2026-11"]).toBe(0);
  });
});

describe("getReadingMonth", () => {
  it("gives the month's days, with the reader's cover over the catalog's", async () => {
    const dates = { month: "2026-12", from: new Date("2026-12-01"), to: new Date("2026-12-31") };
    const at = new Date("2026-12-05");
    model.listMonthBooks.mockResolvedValue([
      { id: "d", coverUrl: "https://mine", book: { title: "Dune", coverUrl: "https://a" }, sessions: [{ date: at }], readThroughs: [] },
      { id: "e", coverUrl: null, book: { title: "Emma", coverUrl: "https://b" }, sessions: [{ date: at }], readThroughs: [{ endedAt: at }] },
    ]);
    await expect(getReadingMonth("user-1", dates)).resolves.toEqual({
      month: "2026-12",
      days: [
        {
          day: "2026-12-05",
          books: [
            { id: "e", title: "Emma", coverUrl: "https://b", finished: true },
            { id: "d", title: "Dune", coverUrl: "https://mine", finished: false },
          ],
        },
      ],
    });
    expect(model.listMonthBooks).toHaveBeenCalledWith("user-1", dates);
  });
});

describe("getFinishedByMonth", () => {
  it("places this year's reads in their months, with the reader's cover over the catalog's", async () => {
    const userBook = { id: "d", coverUrl: "https://mine", book: { title: "Dune", coverUrl: "https://a" } };
    model.listFinishedReads.mockResolvedValue([
      { id: "r1", endedAt: new Date("2026-02-01"), userBook },
      { id: "r2", endedAt: new Date("2026-12-16"), userBook: { ...userBook, coverUrl: null } },
    ]);
    const months = await getFinishedByMonth("user-1", 2026);
    expect(model.listFinishedReads).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
    expect(months).toHaveLength(12);
    expect(months[1]).toEqual({ month: "2026-02", books: [{ readId: "r1", id: "d", title: "Dune", coverUrl: "https://mine" }] });
    expect(months[11].books).toEqual([{ readId: "r2", id: "d", title: "Dune", coverUrl: "https://a" }]);
  });
});

describe("getFormatBreakdown", () => {
  it("counts this year's finished reads by format", async () => {
    model.listFinishedFormats.mockResolvedValue([{ review: null, userBook: { formats: ["EBOOK"] } }, { review: null, userBook: { formats: [] } }]);
    await expect(getFormatBreakdown("user-1", 2026)).resolves.toEqual({
      finished: 2,
      parts: [{ format: "EBOOK", count: 1 }, { format: null, count: 1 }],
    });
    expect(model.listFinishedFormats).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
  });
});

describe("getGenreBreakdown", () => {
  it("counts one genre a read this year: the reader's own once edited, else the catalog's", async () => {
    const tag = (name: string, source: "AI" | "USER") => ({ source, createdAt: new Date("2026-01-01"), genre: { name } });
    const genres = [tag("Historical Fiction", "AI"), tag("Romance", "USER")];
    model.listFinishedGenres.mockResolvedValue([
      { userBook: { genreEdited: false, genre: null, book: { genres } } },
      { userBook: { genreEdited: true, genre: { name: "Fantasy" }, book: { genres } } },
      { userBook: { genreEdited: true, genre: null, book: { genres } } },
    ]);
    await expect(getGenreBreakdown("user-1", 2026)).resolves.toEqual({
      finished: 3,
      parts: [{ genre: "Fantasy", count: 1 }, { genre: "Romance", count: 1 }, { genre: null, count: 1 }],
      other: [null],
    });
    expect(model.listFinishedGenres).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
  });
});

describe("getMosaic", () => {
  const catalog = (name: string) => [{ source: "AI" as const, createdAt: new Date("2026-01-01"), genre: { name } }];
  const owned = (name: string | null) => ({ genreEdited: true, genre: name ? { name } : null, book: { genres: catalog("Romance") } });
  const read = {
    id: "a",
    startedAt: new Date("2026-03-01"),
    startedAtPrecision: "DAY" as const,
    endedAt: new Date("2026-03-04"),
    endedAtPrecision: "DAY" as const,
    userBook: { id: "ub", pageCount: 90, genreEdited: false, genre: null, book: { title: "Emma", pageCount: 400, genres: catalog("Romance") } },
  };

  it("has a square for each read, by the reader's own details and genres", async () => {
    model.listOwnedGenres.mockResolvedValue([owned("Fantasy"), owned("Fantasy"), owned(null), { ...owned(null), genreEdited: false }]);
    model.listMosaicReads.mockResolvedValue([
      read,
      // Read again, with less known.
      { ...read, id: "b", startedAt: null, endedAtPrecision: "YEAR", userBook: { ...read.userBook, pageCount: null, genreEdited: true } },
    ]);
    const book = { id: "ub", title: "Emma" };
    await expect(getMosaic("user-1", 2026)).resolves.toEqual({
      genres: ["Fantasy", "Romance"],
      squares: [
        { id: "a", bands: { month: 2, days: 3, pages: 0, genre: 1 }, book, days: 4, pages: 90, genre: "Romance" },
        { id: "b", bands: { month: null, days: null, pages: 6, genre: null }, book, days: null, pages: 400, genre: null },
      ],
    });
    expect(model.listOwnedGenres).toHaveBeenCalledWith("user-1");
    expect(model.listMosaicReads).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
  });

  it("counts the same reads for its pages", async () => {
    model.countFinishedReads.mockResolvedValue(89);
    await expect(getFinishedCount("user-1", 2026)).resolves.toBe(89);
    expect(model.countFinishedReads).toHaveBeenLastCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
  });
});

describe("getAuthorBreakdown", () => {
  it("counts this year's finished reads by author, the reader's own first", async () => {
    model.listFinishedAuthors.mockResolvedValue([
      { userBook: { authors: ["Nora Roberts"], book: { authors: ["J. D. Robb"] } } },
      { userBook: { authors: [], book: { authors: ["Nora Roberts"] } } },
    ]);
    await expect(getAuthorBreakdown("user-1", 2026)).resolves.toEqual({
      authors: [{ name: "Nora Roberts", count: 2 }],
      more: 0,
    });
    expect(model.listFinishedAuthors).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
  });
});

describe("getPageTotal", () => {
  it("adds this year's finished pages, the reader's own count first", async () => {
    const book = { title: "Dune", coverUrl: "https://a" };
    const ended = { endedAt: new Date("2026-02-01"), endedAtPrecision: "DAY" as const };
    model.listFinishedPages.mockResolvedValue([
      { ...ended, userBook: { id: "a", coverUrl: null, pageCount: 310, book: { ...book, pageCount: 280 } } },
      { ...ended, userBook: { id: "b", coverUrl: null, pageCount: null, book: { ...book, pageCount: 200 } } },
      { ...ended, userBook: { id: "c", coverUrl: "https://b", pageCount: null, book: { ...book, pageCount: null } } },
      { ...ended, userBook: { id: "d", coverUrl: null, pageCount: null, book: { ...book, title: "Emma", pageCount: null } } },
    ]);
    await expect(getPageTotal("user-1", 2026)).resolves.toEqual({
      finished: 4,
      pages: 510,
      missing: [
        { id: "c", title: "Dune", coverUrl: "https://b" },
        { id: "d", title: "Emma", coverUrl: "https://a" },
      ],
    });
    expect(model.listFinishedPages).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
  });
});

describe("getThenVsNow", () => {
  it("compares this reader's year with the one before it, their own details over the catalog's", async () => {
    const row = (day: string, fields: object) => ({
      endedAt: new Date(day),
      endedAtPrecision: "DAY" as const,
      review: null,
      userBook: {
        id: day,
        coverUrl: null,
        pageCount: null,
        formats: ["EBOOK" as const],
        genreEdited: false,
        genre: null,
        book: { title: "Dune", coverUrl: null, pageCount: 200, genres: [] },
        ...fields,
      },
    });
    model.listComparedReads.mockResolvedValue([
      row("2026-01-15", { pageCount: 250, genreEdited: true, genre: { name: "Fantasy" } }),
      row("2026-01-10", {}),
      row("2025-11-01", {}),
      row("2025-02-01", {}),
    ]);
    await expect(getThenVsNow("user-1", 2026, new Date("2026-03-10"))).resolves.toEqual({
      books: { now: 2, before: 1, whole: 2 },
      pages: { now: 450, before: 200, whole: 400 },
      missing: { now: [], before: [] },
      formats: [{ of: "EBOOK", now: 2, before: 1 }],
      genres: [
        { of: "Fantasy", now: 1, before: 0 },
        { of: null, now: 1, before: 1 },
      ],
    });
    expect(model.listComparedReads).toHaveBeenCalledWith("user-1", new Date("2025-01-01"), new Date("2026-12-31"));
  });
});

describe("getYearNumbers", () => {
  it("counts this reader's year, their own details over the catalog's", async () => {
    const read = { id: "r2", endedAt: new Date("2026-03-01"), endedAtPrecision: "DAY" as const, review: null };
    const readThroughs = [{ id: "r1", endedAt: new Date("2020-01-01") }, { id: "r2", endedAt: read.endedAt }];
    const book = { title: "Dune", coverUrl: "https://a", pageCount: 280 };
    model.listNumberedReads.mockResolvedValue([
      { ...read, userBook: { id: "a", coverUrl: null, pageCount: 310, formats: ["AUDIO"], book, readThroughs } },
      { ...read, userBook: { id: "b", coverUrl: null, pageCount: null, formats: [], book: { ...book, pageCount: null }, readThroughs: [readThroughs[1]] } },
    ]);
    const { months, total } = await getYearNumbers("user-1", 2026);
    const missing = [{ id: "b", title: "Dune", coverUrl: "https://a" }];
    expect(months[2]).toEqual({ books: 2, pages: 310, rereads: 1, ebooks: 0, audiobooks: 1, physical: 0, missing });
    expect(total.missing).toEqual(missing);
    expect(model.listNumberedReads).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
  });
});

describe("getBooksAdded", () => {
  it("counts this reader's owned books by year", async () => {
    model.listOwnedBooks.mockResolvedValue([{ acquiredAt: new Date("2025-03-01"), addedAt: new Date("2026-01-01"), formats: ["EBOOK"] }]);
    await expect(getBooksAdded("user-1", 2026)).resolves.toMatchObject([{ year: 2026, total: 0 }, { year: 2025, total: 1 }]);
    expect(model.listOwnedBooks).toHaveBeenCalledWith("user-1");
  });

  it("counts a book with no acquired date in the year it was added for the reader", async () => {
    vi.mocked(findUserById).mockResolvedValue({ timeZone: "America/Sao_Paulo" } as never);
    model.listOwnedBooks.mockResolvedValue([{ acquiredAt: null, addedAt: new Date("2027-01-01T01:00:00Z"), formats: ["EBOOK"] }]);
    await expect(getBooksAdded("user-1", 2027)).resolves.toMatchObject([{ year: 2027, total: 0 }, { year: 2026, total: 1 }]);
  });
});

describe("getFinishedYears", () => {
  it("counts this reader's finished reads by month, apart from those with only a year", async () => {
    model.listFinishedDates.mockResolvedValueOnce([
      { endedAt: new Date("2024-02-01"), endedAtPrecision: "MONTH" },
      { endedAt: new Date("2026-12-31"), endedAtPrecision: "DAY" },
      { endedAt: new Date("2024-02-29"), endedAtPrecision: "DAY" },
      { endedAt: new Date("2024-01-01"), endedAtPrecision: "YEAR" },
      { endedAt: new Date("2020-01-01"), endedAtPrecision: "YEAR" },
    ]);
    const none = Array.from({ length: 12 }, () => 0);
    await expect(getFinishedYears("user-1")).resolves.toEqual([
      { year: 2026, months: none.with(11, 1), undated: 0 },
      { year: 2024, months: none.with(1, 2), undated: 1 },
      { year: 2020, months: none, undated: 1 },
    ]);
    expect(model.listFinishedDates).toHaveBeenCalledWith("user-1");
  });
});

describe("getYearRecords", () => {
  it("compares this reader's reads and progress, their own details over the catalog's", async () => {
    const day = (text: string) => new Date(text);
    const own = { id: "own", coverUrl: "https://own", pageCount: 300, book: { title: "Emma", coverUrl: null, pageCount: 200, authors: ["Catalog"] } };
    const dates = { startedAt: day("2026-02-01"), startedAtPrecision: "DAY" as const, endedAt: day("2026-02-03"), endedAtPrecision: "DAY" as const };
    const userBook = { ...own, authors: ["Reader"], acquiredAt: day("2026-01-30"), acquiredAtPrecision: "DAY" as const };
    const self = (id: string) => ({ id, startedAt: dates.startedAt, endedAt: dates.endedAt });
    model.listRecordReads.mockResolvedValue([
      { id: "r1", ...dates, userBook: { ...userBook, readThroughs: [self("r1")] } },
      { id: "r2", ...dates, userBook: { ...userBook, readThroughs: [self("r2")] } },
    ]);
    model.listRecordBooks.mockResolvedValue([{ ...own, sessions: [{ readThroughId: "r1", date: day("2026-02-02"), percent: 50, createdAt: day("2026-02-02") }] }]);
    const book = { id: "own", title: "Emma", coverUrl: "https://own" };
    expect(await getYearRecords("user-1", 2026)).toEqual({
      fastest: { book, days: 3 },
      longest: null,
      longestBook: { book, pages: 300 },
      wait: { book, days: 2 },
      biggestDay: { book, day: "2026-02-02", pages: 150 },
      busiestMonth: { month: 1, books: 2 },
      author: { name: "Reader", books: 2 },
      pagesPerDay: 150,
    });
    for (const list of [model.listRecordReads, model.listRecordBooks]) {
      expect(list).toHaveBeenCalledWith("user-1", day("2026-01-01"), day("2026-12-31"));
    }
  });
});

it.each([
  ["one of the two owned", ["AUDIO"], [0, 0, 1]],
  ["two", ["EBOOK", "AUDIO"], [1, 0, 1]],
  ["a borrowed copy", ["PHYSICAL"], [0, 1, 0]],
  ["those owned until it's known", [], [1, 0, 1]],
] as const)("counts a read the same everywhere, in %s", async (_, formatsRead, [ebooks, physical, audiobooks]) => {
  const row = {
    id: "r1",
    endedAt: new Date("2026-01-15"),
    endedAtPrecision: "DAY" as const,
    review: { formatsRead: [...formatsRead] },
    userBook: { id: "a", coverUrl: null, pageCount: null, formats: ["EBOOK" as const, "AUDIO" as const], genreEdited: false, genre: null, book: { title: "Dune", coverUrl: null, pageCount: 200, genres: [] }, readThroughs: [] },
  };
  model.listFinishedFormats.mockResolvedValue([row]);
  model.listNumberedReads.mockResolvedValue([row]);
  model.listComparedReads.mockResolvedValue([row]);
  const counts = Object.entries({ EBOOK: ebooks, PHYSICAL: physical, AUDIO: audiobooks }).filter(([, count]) => count > 0);
  const { parts } = await getFormatBreakdown("user-1", 2026);
  expect(Object.fromEntries(parts.map(({ format, count }) => [format, count]))).toEqual(Object.fromEntries(counts));
  expect((await getYearNumbers("user-1", 2026)).total).toMatchObject({ ebooks, physical, audiobooks });
  const compared = (await getThenVsNow("user-1", 2026, new Date("2026-03-10"))).formats;
  expect(Object.fromEntries(compared.map(({ of, now }) => [of, now]))).toEqual(Object.fromEntries(counts));
});
