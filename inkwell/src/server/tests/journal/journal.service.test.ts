import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError, ValidationError } from "@/server/errors";
import * as sessionModel from "@/server/journal/reading-session.model";
import { updateTracking } from "@/server/library/library.model";
import { updateStatus } from "@/server/library/library.service";
import { createReads, findNewestRead, updateReadDates } from "@/server/library/read-through.model";
import { getFirstLogYear } from "@/server/stats/stats.service";
import type { ProgressEntry } from "@/types/journal.type";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));
vi.mock("@/server/journal/reading-session.model");
vi.mock("@/server/library/library.model");
vi.mock("@/server/library/library.service");
vi.mock("@/server/library/read-through.model");
vi.mock("@/server/stats/stats.service");

const { getTrackerDays, listLogBooks, markRead, markReadToday, saveLogDay, trackProgress } = await import("@/server/journal/journal.service");
const model = vi.mocked(sessionModel);

const date = new Date("2026-12-26T00:00:00Z");
const entry = (fields: Partial<ProgressEntry>): ProgressEntry => ({ measure: "PAGE", value: 80, date, ...fields });
const tracked = (fields: Record<string, unknown> = {}) =>
  model.findTrackedBook.mockResolvedValue({
    status: "READING",
    formats: ["EBOOK", "AUDIO"],
    pageCount: null,
    audioMinutes: 600,
    book: { pageCount: 320 },
    readThroughs: [{ id: "r1", startedAt: null }],
    ...fields,
  } as never);

beforeEach(() => {
  vi.resetAllMocks();
  tracked();
  vi.mocked(getFirstLogYear).mockResolvedValue(2026);
});

describe("trackProgress", () => {
  it.each([
    [{ measure: "PAGE", value: 80 }, 25],
    [{ measure: "PERCENT", value: 40 }, 40],
    [{ measure: "TIME_LISTENED", value: 60 }, 10],
    [{ measure: "TIME_LEFT", value: 60 }, 90],
  ] as const)("saves %j on the current read, as only a percentage", async (typed, percent) => {
    await expect(trackProgress("user-1", "ub-1", entry(typed))).resolves.toMatchObject({ percent });
    expect(model.findTrackedBook).toHaveBeenCalledWith("user-1", "ub-1", "tx");
    expect(model.createSession).toHaveBeenCalledWith(
      { userBookId: "ub-1", readThroughId: "r1", date, percent },
      "tx",
    );
    // The way it was typed is remembered, and the length left alone.
    expect(updateTracking).toHaveBeenCalledWith("user-1", "ub-1", { trackBy: typed.measure }, "tx");
  });

  it("uses the reader's page count over the catalog's", async () => {
    tracked({ pageCount: 160 });
    await expect(trackProgress("user-1", "ub-1", entry({ total: 160 }))).resolves.toMatchObject({ percent: 50 });
    expect(updateTracking).toHaveBeenCalledWith("user-1", "ub-1", { trackBy: "PAGE" }, "tx");
  });

  it("saves a corrected length on the reader's copy, and counts from it", async () => {
    await expect(trackProgress("user-1", "ub-1", entry({ total: 400 }))).resolves.toMatchObject({ percent: 20 });
    expect(updateTracking).toHaveBeenCalledWith("user-1", "ub-1", { trackBy: "PAGE", pageCount: 400 }, "tx");
  });

  it("records a finished book as all read, and moves it to Finished that day", async () => {
    await expect(trackProgress("user-1", "ub-1", entry({ value: undefined, finished: true }))).resolves.toMatchObject({ percent: 100 });
    expect(model.createSession).toHaveBeenCalledWith({ userBookId: "ub-1", readThroughId: "r1", date, percent: 100 }, "tx");
    expect(updateStatus).toHaveBeenCalledWith("user-1", "ub-1", "FINISHED", date, undefined, "tx");
  });

  it("leaves the book on Reading otherwise, even at 100%", async () => {
    await trackProgress("user-1", "ub-1", entry({ measure: "PERCENT", value: 100 }));
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it("keeps a length typed for a book that had none", async () => {
    tracked({ book: { pageCount: null }, audioMinutes: null });
    await trackProgress("user-1", "ub-1", entry({ total: 160 }));
    expect(updateTracking).toHaveBeenCalledWith("user-1", "ub-1", { trackBy: "PAGE", pageCount: 160 }, "tx");
    await trackProgress("user-1", "ub-1", entry({ measure: "TIME_LEFT", value: 60, total: 120 }));
    expect(updateTracking).toHaveBeenCalledWith("user-1", "ub-1", { trackBy: "TIME_LEFT", audioMinutes: 120 }, "tx");
  });

  it.each([
    [{}, { measure: "PAGE", value: 321 }, "This book has 320 pages."],
    [{}, { measure: "TIME_LEFT", value: 601 }, "This audiobook is 10 h long."],
    [{ book: { pageCount: null } }, { measure: "PAGE" }, "Enter how many pages the book has."],
    [{ audioMinutes: null }, { measure: "TIME_LEFT" }, "Enter the audiobook's length."],
    [{ formats: ["EBOOK"] }, { measure: "TIME_LEFT" }, "This book can't be tracked that way. Check its formats."],
    [{ status: "FINISHED" }, {}, "Move this book to Reading to track your progress."],
  ] as const)("with %j refuses %j", async (fields, typed, message) => {
    tracked(fields);
    await expect(trackProgress("user-1", "ub-1", entry(typed))).rejects.toThrow(new ValidationError(message));
    expect(model.createSession).not.toHaveBeenCalled();
  });

  it("refuses a book that isn't in this reader's library", async () => {
    model.findTrackedBook.mockResolvedValue(null);
    await expect(trackProgress("user-1", "ub-1", entry({}))).rejects.toThrow(NotFoundError);
  });

  it("opens a read with no dates for a book on Reading that has none", async () => {
    tracked({ readThroughs: [] });
    vi.mocked(findNewestRead).mockResolvedValue({ id: "r-new" } as never);
    await trackProgress("user-1", "ub-1", entry({}));
    expect(createReads).toHaveBeenCalledWith([{ userBookId: "ub-1" }], "tx");
    expect(model.createSession).toHaveBeenCalledWith(expect.objectContaining({ readThroughId: "r-new" }), "tx");
  });
});

describe("markRead", () => {
  const day = (text: string) => new Date(`2026-12-${text}T00:00:00Z`);
  const openRead = (startedAt: Date | null) => tracked({ readThroughs: [{ id: "r1", startedAt }] });

  it("records the day with the reader where they were by then", async () => {
    model.findSessionBy.mockResolvedValue({ date: day("25"), percent: 40 });
    await expect(markRead("user-1", "ub-1", date)).resolves.toEqual({ moved: false });
    expect(model.findTrackedBook).toHaveBeenCalledWith("user-1", "ub-1", "tx");
    expect(model.findSessionBy).toHaveBeenCalledWith("user-1", "r1", date, "tx");
    expect(model.createSession).toHaveBeenCalledWith({ userBookId: "ub-1", readThroughId: "r1", date, percent: 40 }, "tx");
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it("is at zero on a day before any progress", async () => {
    await markRead("user-1", "ub-1", day("10"));
    expect(model.createSession).toHaveBeenCalledWith(expect.objectContaining({ date: day("10"), percent: 0 }), "tx");
  });

  it("records a day once", async () => {
    model.findSessionBy.mockResolvedValue({ date, percent: 40 });
    await markRead("user-1", "ub-1", date);
    expect(model.createSession).not.toHaveBeenCalled();
  });

  it("moves a TBR book to Reading, started on that day", async () => {
    tracked({ status: "TO_READ", readThroughs: [] });
    vi.mocked(findNewestRead).mockResolvedValue({ id: "r-new", startedAt: day("20") } as never);
    await expect(markRead("user-1", "ub-1", day("20"))).resolves.toEqual({ moved: true });
    expect(updateStatus).toHaveBeenCalledWith("user-1", "ub-1", "READING", day("20"), undefined, "tx");
    expect(model.createSession).toHaveBeenCalledWith(
      { userBookId: "ub-1", readThroughId: "r-new", date: day("20"), percent: 0 },
      "tx",
    );
    expect(updateReadDates).not.toHaveBeenCalled();
  });

  it("moves the start back to an earlier day read, but never forward or from unknown", async () => {
    openRead(day("20"));
    await markRead("user-1", "ub-1", day("15"));
    expect(updateReadDates).toHaveBeenCalledWith("user-1", "r1", { startedAt: day("15"), startedAtPrecision: "DAY" }, "tx");
    vi.mocked(updateReadDates).mockClear();
    await markRead("user-1", "ub-1", day("22"));
    openRead(null);
    await markRead("user-1", "ub-1", day("15"));
    expect(updateReadDates).not.toHaveBeenCalled();
  });

  it("refuses a book that isn't theirs, or on another list", async () => {
    for (const status of ["DNF", "WISHLIST"]) {
      tracked({ status });
      await expect(markRead("user-1", "ub-1", date)).rejects.toThrow(ValidationError);
    }
    model.findTrackedBook.mockResolvedValue(null);
    await expect(markRead("user-1", "ub-1", date)).rejects.toThrow(NotFoundError);
    expect(model.createSession).not.toHaveBeenCalled();
  });
});

describe("markReadToday", () => {
  it("starts a read that had no start date", async () => {
    model.findFirstSession.mockResolvedValue({ date });
    await markReadToday("user-1", "ub-1", date);
    expect(model.createSession).toHaveBeenCalledWith({ userBookId: "ub-1", readThroughId: "r1", date, percent: 0 }, "tx");
    expect(model.findFirstSession).toHaveBeenCalledWith("user-1", "r1", "tx");
    expect(updateReadDates).toHaveBeenCalledWith("user-1", "r1", { startedAt: date, startedAtPrecision: "DAY" }, "tx");
  });

  it("starts it on an earlier day already logged", async () => {
    const earlier = new Date("2026-12-24T00:00:00Z");
    model.findFirstSession.mockResolvedValue({ date: earlier });
    await markReadToday("user-1", "ub-1", date);
    expect(updateReadDates).toHaveBeenCalledWith("user-1", "r1", { startedAt: earlier, startedAtPrecision: "DAY" }, "tx");
  });

  it("leaves a known start alone, and a finished book's", async () => {
    tracked({ readThroughs: [{ id: "r1", startedAt: new Date("2026-12-01T00:00:00Z") }] });
    await markReadToday("user-1", "ub-1", date);
    tracked({ status: "FINISHED", readThroughs: [] });
    model.findFinishedReads.mockResolvedValue([{ id: "f1", startedAt: null, endedAt: date, endedAtPrecision: "DAY" }] as never);
    await markReadToday("user-1", "ub-1", date);
    expect(updateReadDates).not.toHaveBeenCalled();
  });
});

describe("markRead on a finished book", () => {
  const day = (text: string) => new Date(`2026-12-${text}T00:00:00Z`);
  const finishedRead = { id: "f1", startedAt: day("10"), startedAtPrecision: "DAY", endedAt: day("16"), endedAtPrecision: "DAY" };

  beforeEach(() => {
    tracked({ status: "FINISHED", readThroughs: [] });
    model.findFinishedReads.mockResolvedValue([finishedRead] as never);
  });

  it("logs the day on its finished read, and leaves it on Finished", async () => {
    await expect(markRead("user-1", "ub-1", day("12"))).resolves.toEqual({ moved: false });
    expect(model.findFinishedReads).toHaveBeenCalledWith("user-1", "ub-1", "tx");
    expect(model.createSession).toHaveBeenCalledWith(
      { userBookId: "ub-1", readThroughId: "f1", date: day("12"), percent: 0 },
      "tx",
    );
    expect(updateStatus).not.toHaveBeenCalled();
    expect(updateReadDates).not.toHaveBeenCalled();
  });

  it("moves its start back for an earlier day, never its end", async () => {
    await markRead("user-1", "ub-1", day("05"));
    expect(vi.mocked(updateReadDates).mock.calls).toEqual([
      ["user-1", "f1", { startedAt: day("05"), startedAtPrecision: "DAY" }, "tx"],
    ]);
  });

  it("refuses a day after it was finished", async () => {
    await expect(markRead("user-1", "ub-1", day("17"))).rejects.toThrow(
      new ValidationError("A book can't be logged on a day after you finished it."),
    );
    expect(model.createSession).not.toHaveBeenCalled();
    expect(createReads).not.toHaveBeenCalled();
  });

  it("starts on its next day when the day it started is taken off", async () => {
    model.findFirstSession.mockResolvedValue({ date: day("12") });
    await saveLogDay("user-1", day("10"), { added: [], removed: ["ub-1"] });
    expect(updateReadDates).toHaveBeenCalledWith("user-1", "f1", { startedAt: day("12"), startedAtPrecision: "DAY" }, "tx");
  });
});

describe("saveLogDay", () => {
  const day = (text: string) => new Date(`2026-12-${text}T00:00:00Z`);
  const startedOn = (startedAt: Date | null, startedAtPrecision = "DAY") =>
    tracked({ readThroughs: [{ id: "r1", startedAt, startedAtPrecision }] });
  const remove = () => saveLogDay("user-1", date, { added: [], removed: ["ub-1"] });

  it("refuses a day before the reader's first year, and takes its first day", async () => {
    await expect(saveLogDay("user-1", new Date("2025-12-31"), { added: ["ub-1"], removed: ["ub-2"] })).rejects.toThrow(
      new ValidationError("Pick a day from 2026 on."),
    );
    expect(getFirstLogYear).toHaveBeenCalledWith("user-1", expect.any(Date));
    expect(model.deleteDaySessions).not.toHaveBeenCalled();
    expect(model.createSession).not.toHaveBeenCalled();
    await expect(saveLogDay("user-1", new Date("2026-01-01"), { added: [], removed: [] })).resolves.toEqual({ moved: false });
  });

  it("adds and removes books in one transaction, saying if one moved", async () => {
    tracked({ status: "TO_READ", readThroughs: [] });
    vi.mocked(findNewestRead).mockResolvedValue({ id: "r-new", startedAt: date } as never);
    await expect(saveLogDay("user-1", date, { added: ["ub-1"], removed: ["ub-2"] })).resolves.toEqual({ moved: true });
    expect(model.deleteDaySessions).toHaveBeenCalledWith("user-1", "ub-2", date, "tx");
    expect(model.createSession).toHaveBeenCalledWith(expect.objectContaining({ userBookId: "ub-1", date }), "tx");
  });

  it("starts the read on its next day when the day it started is removed", async () => {
    startedOn(date);
    model.findFirstSession.mockResolvedValue({ date: day("28") });
    await expect(remove()).resolves.toEqual({ moved: false });
    expect(model.findFirstSession).toHaveBeenCalledWith("user-1", "r1", "tx");
    expect(updateReadDates).toHaveBeenCalledWith("user-1", "r1", { startedAt: day("28"), startedAtPrecision: "DAY" }, "tx");
  });

  it("keeps the start with no day left, or when it's another day or only a month", async () => {
    startedOn(date);
    model.findFirstSession.mockResolvedValue(null);
    await remove();
    model.findFirstSession.mockResolvedValue({ date: day("28") });
    startedOn(day("20"));
    await remove();
    startedOn(date, "MONTH");
    await remove();
    startedOn(null);
    await remove();
    expect(updateReadDates).not.toHaveBeenCalled();
    expect(model.deleteDaySessions).toHaveBeenCalledTimes(4);
  });

  it("refuses a book that isn't theirs", async () => {
    model.findTrackedBook.mockResolvedValue(null);
    await expect(remove()).rejects.toThrow(NotFoundError);
    expect(model.deleteDaySessions).not.toHaveBeenCalled();
  });
});

describe("listLogBooks", () => {
  it("puts that day's books first, then Reading, then Finished, then TBR, with the reader's details", async () => {
    const book = { title: "Dune", authors: ["F. Herbert"], coverUrl: "https://a" };
    const ended = (day: string) => [{ outcome: "FINISHED", startedAt: null, endedAt: new Date(day), endedAtPrecision: "DAY" }];
    const row = (id: string, status: string, logged = false, readThroughs = ended("2026-12-20")) =>
      ({ id, status, authors: [], coverUrl: null, book, sessions: logged ? [{ id: "s" }] : [], readThroughs }) as never;
    model.listLogBooks.mockResolvedValue([
      row("tbr", "TO_READ"),
      row("finished-later", "FINISHED", false, ended("2026-12-28")),
      row("finished-before", "FINISHED"),
      row("reading", "READING"),
      row("finished", "FINISHED", true),
      { id: "logged", status: "READING", authors: ["Frank Herbert"], coverUrl: "https://b", book, sessions: [{ id: "s" }], readThroughs: [] },
    ] as never);
    const books = await listLogBooks("user-1", date);
    expect(books.map(({ id }) => id)).toEqual(["finished", "logged", "reading", "finished-later", "tbr"]);
    expect(books[1]).toEqual({
      id: "logged",
      title: "Dune",
      authors: ["Frank Herbert"],
      coverUrl: "https://b",
      status: "READING",
      logged: true,
    });
    expect(books[2]).toMatchObject({ authors: ["F. Herbert"], coverUrl: "https://a", logged: false });
    expect(model.listLogBooks).toHaveBeenCalledWith("user-1", date);
  });

  it("puts the books being read by that day after those logged, by title", async () => {
    const row = (id: string, status: string, startedAt: string | null, endedAt: string | null, logged = false) => ({
      id,
      status,
      authors: [],
      coverUrl: null,
      book: { title: id, authors: [], coverUrl: null },
      sessions: logged ? [{ id: "s" }] : [],
      readThroughs: [
        {
          outcome: endedAt ? "FINISHED" : null,
          startedAt: startedAt && new Date(startedAt),
          startedAtPrecision: "DAY",
          endedAt: endedAt && new Date(endedAt),
          endedAtPrecision: "DAY",
        },
      ],
    });
    // By title, as the model gives them.
    model.listLogBooks.mockResolvedValue([
      row("a finished months later", "FINISHED", "2027-02-01", "2027-03-01"),
      row("b being read, then finished", "FINISHED", "2026-12-20", "2026-12-30"),
      row("c read before, on the TBR", "TO_READ", "2026-12-20", "2026-12-30"),
      row("d started after", "READING", "2026-12-27", null),
      row("e being read", "READING", "2026-12-26", null),
      row("f no dates", "READING", null, null),
      row("g logged", "READING", "2026-12-01", null, true),
    ] as never);
    const books = await listLogBooks("user-1", date);
    expect(books.map(({ id }) => id[0]).join("")).toBe("gbedfac");
  });

  it("refuses a day before the reader's first year", async () => {
    await expect(listLogBooks("user-1", new Date("2025-12-31"))).rejects.toThrow("Pick a day from 2026 on.");
    expect(model.listLogBooks).not.toHaveBeenCalled();
  });
});

it("getTrackerDays works out a year's days from this reader's books", async () => {
  model.listYearBooks.mockResolvedValue([
    { id: "ub-1", book: { title: "Dune" }, sessions: [{ readThroughId: "r1", date, percent: 25, createdAt: date }] },
  ]);
  await expect(getTrackerDays("user-1", 2026)).resolves.toEqual([
    { day: "2026-12-26", percent: 25, books: [{ id: "ub-1", title: "Dune", percent: 25 }] },
  ]);
  expect(model.listYearBooks).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
});
