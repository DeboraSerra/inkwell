import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadingStatus } from "@/generated/prisma/enums";

// A fake Prisma client that records every call.
type Args = { where?: { userId?: string; status?: string }; orderBy?: unknown };
const calls: { method: string; args: Args }[] = [];

const recorder = () =>
  new Proxy(
    {},
    {
      get: (_target, method: string) =>
        vi.fn(async (args: Args) => {
          calls.push({ method, args });
          return [];
        }),
    },
  );

vi.mock("@/server/db", () => ({ prisma: { userBook: recorder(), readingSession: recorder(), readThrough: recorder() } }));

const model = await import("@/server/stats/stats.model");

beforeEach(() => {
  calls.length = 0;
});

describe("stats.model", () => {
  it("lists only this reader's books on the Reading list", async () => {
    await model.listReadingBooks("user-1");
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userId: "user-1", status: ReadingStatus.READING });
  });

  it("lists when only this reader's finished reads ended", async () => {
    await model.listFinishedDates("user-1");
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { not: null } });
  });

  it("lists each day only this reader read something, once", async () => {
    await model.listReadingDays("user-1");
    expect(calls).toEqual([
      { method: "groupBy", args: { by: ["date"], where: { userBook: { userId: "user-1" } }, orderBy: { date: "desc" } } },
    ]);
  });

  it("counts only this reader's finished reads in a period", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.countFinishedReads("user-1", from, to);
    expect(calls).toEqual([
      {
        method: "count",
        args: { where: { userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } } },
      },
    ]);
  });

  it("lists only this reader's books logged as read in a month, with their finishes", async () => {
    const dates = { month: "2026-12", from: new Date("2026-12-01"), to: new Date("2026-12-31") };
    await model.listMonthBooks("user-1", dates);
    const inMonth = { gte: dates.from, lte: dates.to };
    const finished = { outcome: "FINISHED", endedAt: inMonth, endedAtPrecision: "DAY" };
    expect(calls).toHaveLength(1);
    expect(calls[0].args).toMatchObject({
      where: { userId: "user-1", sessions: { some: { date: inMonth } } },
      select: { sessions: { where: { date: inMonth } }, readThroughs: { where: finished } },
    });
  });

  it("lists only this reader's finished reads in a period, less those with only a year", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listFinishedReads("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args).toMatchObject({
      where: {
        userBook: { userId: "user-1" },
        outcome: "FINISHED",
        endedAt: { gte: from, lte: to },
        endedAtPrecision: { not: "YEAR" },
      },
    });
  });

  it("lists the formats of only this reader's finished reads in a period", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listFinishedFormats("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
  });

  it("lists the genres of only this reader's finished reads in a period", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listFinishedGenres("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
  });

  it("lists only this reader's finished reads for the mosaic, in the order they were finished", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listMosaicReads("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
    expect(calls[0].args.orderBy).toEqual([{ endedAt: "asc" }, { createdAt: "asc" }, { id: "asc" }]);
  });

  it("lists when only this reader got the books they own", async () => {
    await model.listOwnedBooks("user-1");
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userId: "user-1", formats: { isEmpty: false } });
  });

  it("lists the genres of only this reader's owned books", async () => {
    await model.listOwnedGenres("user-1");
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userId: "user-1", formats: { isEmpty: false } });
  });

  it("lists the authors of only this reader's finished reads in a period, the latest first", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listFinishedAuthors("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
    expect(calls[0].args.orderBy).toEqual([{ endedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }]);
  });

  it("lists the pages of only this reader's finished reads in a period", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listFinishedPages("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
  });

  it("lists only this reader's finished reads in a period to compare years", async () => {
    const [from, to] = [new Date("2025-01-01"), new Date("2026-12-31")];
    await model.listComparedReads("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
  });

  it("lists only this reader's finished reads in a period for the year in numbers", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listNumberedReads("user-1", from, to);
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
  });

  it("lists only this reader's finished reads, and books with progress, for the year's records", async () => {
    const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
    await model.listRecordReads("user-1", from, to);
    await model.listRecordBooks("user-1", from, to);
    expect(calls.map(({ args }) => args.where)).toEqual([
      { userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } },
      { userId: "user-1", sessions: { some: { date: { gte: from, lte: to } } } },
    ]);
  });

  it("finds only this reader's first finished read", async () => {
    await model.findFirstFinished("user-1");
    expect(calls[0].method).toBe("findFirst");
    expect(calls[0].args.where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { not: null } });
    expect(calls[0].args.orderBy).toEqual({ endedAt: "asc" });
  });

  it("lists only this reader's updates, of the reads with one since a day", async () => {
    const since = new Date("2026-12-25");
    await model.listSessionsOfReadsSince("user-1", since);
    expect(calls[0].args.where).toEqual({
      userBook: { userId: "user-1" },
      readThrough: { sessions: { some: { date: { gte: since } } } },
    });
  });
});
