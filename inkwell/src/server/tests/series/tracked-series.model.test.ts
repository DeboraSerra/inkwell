import { beforeEach, expect, it, vi } from "vitest";

const trackedSeries = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { trackedSeries } }));

const model = await import("@/server/series/tracked-series.model");
const details = { name: "Harry Potter", bookCount: 7 };
const own = { id: "s1", userId: "user-1" };

beforeEach(() => vi.resetAllMocks());

it("reads only this reader's series", async () => {
  await model.listTrackedSeries("user-1", 2026);
  await model.findTrackedSeries("user-1", "s1");
  expect(trackedSeries.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-1", year: 2026 } }));
  expect(trackedSeries.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: own }));
});

it("adds one as this reader's, whatever is passed", async () => {
  await model.createTrackedSeries("user-1", { ...details, year: 2026, position: 1, userId: "user-2" } as never);
  expect(trackedSeries.create).toHaveBeenCalledWith(expect.objectContaining({ data: { ...details, year: 2026, position: 1, userId: "user-1" } }));
});

it("changes and removes only this reader's, and says when there was none", async () => {
  trackedSeries.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  trackedSeries.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  expect([await model.updateTrackedSeries("user-1", "s1", details), await model.updateTrackedSeries("user-1", "s1", details)]).toEqual([true, false]);
  expect([await model.deleteTrackedSeries("user-1", "s1"), await model.deleteTrackedSeries("user-1", "s1")]).toEqual([true, false]);
  expect(trackedSeries.updateMany).toHaveBeenCalledWith({ where: own, data: details });
  expect(trackedSeries.deleteMany).toHaveBeenCalledWith({ where: own });
});
