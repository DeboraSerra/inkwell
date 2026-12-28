import { expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ monthPick: { findMany: vi.fn(), upsert: vi.fn() }, readThrough: { findMany: vi.fn() } }));
vi.mock("@/server/db", () => ({ prisma: db }));

const model = await import("@/server/favorites/month-pick.model");

it("reads and saves only this reader's picks, one a month", async () => {
  await model.listMonthPicks("user-1", 2026);
  expect(db.monthPick.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-1", year: 2026 } }));
  await model.saveMonthPick("user-1", 2026, { month: 3, readId: "r1" });
  expect(db.monthPick.upsert).toHaveBeenCalledWith({
    where: { userId_year_month: { userId: "user-1", year: 2026, month: 3 } },
    create: { userId: "user-1", year: 2026, month: 3, readId: "r1" },
    update: { readId: "r1" },
  });
});

it("reads only this reader's finished reads", async () => {
  await model.listFinishedReadsOf("user-1", ["b1"]);
  expect(db.readThrough.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userBookId: { in: ["b1"] }, userBook: { userId: "user-1" }, outcome: "FINISHED" } }));
});
