import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError, ValidationError } from "@/server/errors";
import * as sessionModel from "@/server/journal/reading-session.model";
import { updateTracking } from "@/server/library/library.model";
import { updateStatus } from "@/server/library/library.service";
import { createReads, findNewestRead } from "@/server/library/read-through.model";
import type { ProgressEntry } from "@/types/journal.type";

vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));
vi.mock("@/server/journal/reading-session.model");
vi.mock("@/server/library/library.model");
vi.mock("@/server/library/library.service");
vi.mock("@/server/library/read-through.model");

const { markRead, trackProgress } = await import("@/server/journal/journal.service");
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
    readThroughs: [{ id: "r1", sessions: [] }],
    ...fields,
  } as never);

beforeEach(() => {
  vi.resetAllMocks();
  tracked();
});

describe("trackProgress", () => {
  it.each([
    [{ measure: "PAGE", value: 80 }, 25],
    [{ measure: "PERCENT", value: 40 }, 40],
    [{ measure: "TIME_LISTENED", value: 60 }, 10],
    [{ measure: "TIME_LEFT", value: 60 }, 90],
  ] as const)("saves %j on the current read, as only a percentage", async (typed, percent) => {
    await expect(trackProgress("user-1", "ub-1", entry(typed))).resolves.toBe(percent);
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
    await expect(trackProgress("user-1", "ub-1", entry({ total: 160 }))).resolves.toBe(50);
    expect(updateTracking).toHaveBeenCalledWith("user-1", "ub-1", { trackBy: "PAGE" }, "tx");
  });

  it("saves a corrected length on the reader's copy, and counts from it", async () => {
    await expect(trackProgress("user-1", "ub-1", entry({ total: 400 }))).resolves.toBe(20);
    expect(updateTracking).toHaveBeenCalledWith("user-1", "ub-1", { trackBy: "PAGE", pageCount: 400 }, "tx");
  });

  it("records a finished book as all read, and moves it to Finished that day", async () => {
    await expect(trackProgress("user-1", "ub-1", entry({ value: undefined, finished: true }))).resolves.toBe(100);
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
  const readOn = (day: string) =>
    tracked({ readThroughs: [{ id: "r1", sessions: [{ date: new Date(`2026-12-${day}T00:00:00Z`), percent: 40 }] }] });

  it("records the day with the reader where they already were", async () => {
    readOn("25");
    await markRead("user-1", "ub-1", date);
    expect(model.findTrackedBook).toHaveBeenCalledWith("user-1", "ub-1", "tx");
    expect(model.createSession).toHaveBeenCalledWith({ userBookId: "ub-1", readThroughId: "r1", date, percent: 40 }, "tx");
  });

  it("starts at zero for a book with no progress", async () => {
    await markRead("user-1", "ub-1", date);
    expect(model.createSession).toHaveBeenCalledWith(expect.objectContaining({ percent: 0 }), "tx");
  });

  it("records a day once", async () => {
    readOn("26");
    await markRead("user-1", "ub-1", date);
    expect(model.createSession).not.toHaveBeenCalled();
  });

  it("refuses a book that isn't theirs or isn't being read", async () => {
    tracked({ status: "FINISHED" });
    await expect(markRead("user-1", "ub-1", date)).rejects.toThrow(ValidationError);
    model.findTrackedBook.mockResolvedValue(null);
    await expect(markRead("user-1", "ub-1", date)).rejects.toThrow(NotFoundError);
    expect(model.createSession).not.toHaveBeenCalled();
  });
});
