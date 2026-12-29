import { beforeEach, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/server/db", () => ({ prisma: { readThrough: { findMany } } }));

const model = await import("@/server/graveyard/grave.model");
const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
const inPeriod = { endedAt: { gte: from, lte: to } };

beforeEach(() => findMany.mockClear());

it.each([[true, [inPeriod, { endedAt: null }]], [false, [inPeriod]]])("lists only this reader's reads given up on, undated ones too: %s", async (hasUndated, OR) => {
  await model.listGivenUpReads("user-1", from, to, hasUndated);
  expect(findMany.mock.calls[0][0].where).toEqual({ userBook: { userId: "user-1" }, outcome: "DNF", OR });
});

it("lists when this reader's reads given up on ended", async () => {
  await model.listGivenUpDates("user-1");
  expect(findMany.mock.calls[0][0].where).toEqual({ userBook: { userId: "user-1" }, outcome: "DNF", endedAt: { not: null } });
});
