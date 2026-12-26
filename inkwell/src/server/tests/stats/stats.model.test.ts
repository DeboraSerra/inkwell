import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadingStatus } from "@/generated/prisma/enums";

// A fake Prisma client that records every call.
type Args = { where?: { userId?: string; status?: string } };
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
});
