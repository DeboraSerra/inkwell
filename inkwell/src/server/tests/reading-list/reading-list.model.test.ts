import { expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/server/db", () => ({ prisma: { readThrough: { findMany } } }));

const { listReadsFinished } = await import("@/server/reading-list/reading-list.model");

it("lists only this reader's reads finished in the period", async () => {
  const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
  await listReadsFinished("user-1", from, to);
  expect(findMany.mock.calls[0][0].where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } });
});
