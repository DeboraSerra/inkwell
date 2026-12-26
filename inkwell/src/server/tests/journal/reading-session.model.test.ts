import { describe, expect, it, vi } from "vitest";
import * as model from "@/server/journal/reading-session.model";

vi.mock("@/server/db", () => ({ prisma: {} }));

const fakeDb = () => {
  const userBook = { findFirst: vi.fn(async (_args: unknown) => null) };
  const readingSession = {
    findMany: vi.fn(async (_args: unknown) => []),
    create: vi.fn(async (_args: unknown) => ({})),
  };
  return { userBook, readingSession, db: { userBook, readingSession } as never };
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
});
