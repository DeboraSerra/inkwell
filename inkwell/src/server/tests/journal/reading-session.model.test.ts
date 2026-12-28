import { describe, expect, it, vi } from "vitest";
import * as model from "@/server/journal/reading-session.model";

vi.mock("@/server/db", () => ({ prisma: {} }));

const fakeDb = () => {
  const userBook = { findFirst: vi.fn(async (_args: unknown) => null),
    findMany: vi.fn(async (_args: unknown) => []),
  };
  const readingSession = {
    findFirst: vi.fn(async (_args: unknown) => null),
    create: vi.fn(async (_args: unknown) => ({})),
    deleteMany: vi.fn(async (_args: unknown) => ({ count: 0 })),
  };
  const readThrough = { findMany: vi.fn(async (_args: unknown) => []) };
  return { userBook, readingSession, readThrough, db: { userBook, readingSession, readThrough } as never };
};

describe("reading-session.model", () => {
  it("finds only this reader's book, with only its open read", async () => {
    const { userBook, db } = fakeDb();
    await model.findTrackedBook("user-1", "ub-1", db);
    expect(userBook.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ub-1", userId: "user-1" },
        select: expect.objectContaining({ readThroughs: expect.objectContaining({ where: { outcome: null }, take: 1 }) }),
      }),
    );
  });

  it("finds only this reader's finished reads of a book", async () => {
    const { readThrough, db } = fakeDb();
    await model.findFinishedReads("user-1", "ub-1", db);
    expect(readThrough.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userBookId: "ub-1", userBook: { userId: "user-1" }, outcome: "FINISHED" } }),
    );
  });

  it("adds an update as given", async () => {
    const { readingSession, db } = fakeDb();
    const data = {
      userBookId: "ub-1",
      readThroughId: "r1",
      date: new Date("2026-12-26"),
      percent: 25,
    };
    await model.createSession(data, db);
    expect(readingSession.create).toHaveBeenCalledWith({ data });
  });

  it("finds where this reader's read stood by a day", async () => {
    const { readingSession, db } = fakeDb();
    const date = new Date("2026-12-20");
    await model.findSessionBy("user-1", "r1", date, db);
    expect(readingSession.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { readThroughId: "r1", userBook: { userId: "user-1" }, date: { lte: date } },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      }),
    );
  });

  it("lists only this reader's books: Reading, TBR, Finished and any read that day", async () => {
    const { userBook, db } = fakeDb();
    const date = new Date("2026-12-20");
    await model.listLogBooks("user-1", date, db);
    expect(userBook.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "user-1",
          OR: [{ status: { in: ["READING", "TO_READ", "FINISHED"] } }, { sessions: { some: { date } } }],
        },
        select: expect.objectContaining({
          readThroughs: expect.objectContaining({
            where: { OR: [{ outcome: null }, { outcome: "FINISHED" }] },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          }),
        }),
      }),
    );
  });

  it("deletes only this reader's updates on one book and day", async () => {
    const { readingSession, db } = fakeDb();
    const date = new Date("2026-12-20");
    await model.deleteDaySessions("user-1", "ub-1", date, db);
    expect(readingSession.deleteMany).toHaveBeenCalledWith({
      where: { userBookId: "ub-1", date, userBook: { userId: "user-1" } },
    });
  });

  it("finds the first day of this reader's read", async () => {
    const { readingSession, db } = fakeDb();
    await model.findFirstSession("user-1", "r1", db);
    expect(readingSession.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { readThroughId: "r1", userBook: { userId: "user-1" } },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      }),
    );
  });
});

it("lists only this reader's books read in a year, with the updates before it", async () => {
  const { userBook, db } = fakeDb();
  const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
  await model.listYearBooks("user-1", from, to, db);
  expect(userBook.findMany).toHaveBeenCalledWith({
    where: { userId: "user-1", sessions: { some: { date: { gte: from, lte: to } } } },
    select: expect.objectContaining({ sessions: expect.objectContaining({ where: { date: { lte: to } } }) }),
  });
});
