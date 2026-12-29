import { beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ readThrough: { count: vi.fn() }, epitaph: { upsert: vi.fn(), deleteMany: vi.fn() } }));
vi.mock("@/server/db", () => ({ prisma: db }));

const model = await import("@/server/graveyard/epitaph.model");

beforeEach(() => vi.clearAllMocks());

it("finds a grave only for this reader's read given up on", async () => {
  db.readThrough.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
  expect(await model.hasGrave("user-1", "r1")).toBe(true);
  expect(await model.hasGrave("user-1", "r1")).toBe(false);
  expect(db.readThrough.count).toHaveBeenCalledWith({ where: { id: "r1", userBook: { userId: "user-1" }, outcome: "DNF" } });
});

it("keeps one epitaph a read", async () => {
  await model.saveEpitaph("r1", "Not today.");
  expect(db.epitaph.upsert).toHaveBeenCalledWith({
    where: { readThroughId: "r1" },
    create: { readThroughId: "r1", text: "Not today." },
    update: { text: "Not today." },
  });
});

it("removes only this reader's", async () => {
  await model.removeEpitaph("user-1", "r1");
  expect(db.epitaph.deleteMany).toHaveBeenCalledWith({ where: { readThroughId: "r1", readThrough: { userBook: { userId: "user-1" } } } });
});
