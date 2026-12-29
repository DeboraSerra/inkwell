import { beforeEach, expect, it, vi } from "vitest";

const trackedSeries = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn(), groupBy: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { trackedSeries } }));

const model = await import("@/server/series/tracked-series.model");
const details = { name: "Harry Potter", bookCount: 7 };
const tx = { $queryRaw: vi.fn(), trackedSeries, trackedSeriesBook: { deleteMany: vi.fn(), createMany: vi.fn(), updateMany: vi.fn() } };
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

it("holds and fills only this reader's series", async () => {
  await model.lockTrackedSeries("user-1", "s1", tx as never);
  const [sql, ...values] = tx.$queryRaw.mock.calls[0];
  expect(sql.join("?")).toContain('"id" = ? AND "userId" = ? FOR UPDATE');
  expect(values).toEqual(["s1", "user-1"]);
  await model.replaceSeriesBooks("user-1", "s1", [{ square: 2, bookId: "a" }], tx as never);
  expect(tx.trackedSeriesBook.deleteMany).toHaveBeenCalledWith({ where: { seriesId: "s1", series: { userId: "user-1" } } });
  expect(tx.trackedSeriesBook.createMany).toHaveBeenCalledWith({ data: [{ seriesId: "s1", square: 2, userBookId: "a" }] });
  await model.updateBookCount("user-1", "s1", 9, tx as never);
  expect(trackedSeries.updateMany).toHaveBeenCalledWith({ where: own, data: { bookCount: 9 } });
});

it("empties the squares with no books, and inserts nothing", async () => {
  await model.replaceSeriesBooks("user-1", "s1", [], tx as never);
  expect(tx.trackedSeriesBook.deleteMany).toHaveBeenCalled();
  expect(tx.trackedSeriesBook.createMany).not.toHaveBeenCalled();
});

it("gives a book's squares to another, only in this reader's series without it", async () => {
  await model.moveSeriesBook("user-1", "from", "to", tx as never);
  expect(tx.trackedSeriesBook.updateMany).toHaveBeenCalledWith({
    where: { userBookId: "from", series: { userId: "user-1", books: { none: { userBookId: "to" } } } },
    data: { userBookId: "to" },
  });
});

it("holds only this reader's lists", async () => {
  await model.lockSeriesLists("user-1", tx as never);
  const [sql, ...values] = tx.$queryRaw.mock.calls[0];
  expect(sql.join("?")).toContain('"User" WHERE "id" = ? FOR NO KEY UPDATE');
  expect(values).toEqual(["user-1"]);
});

it("knows the years only this reader has any in", async () => {
  trackedSeries.groupBy.mockResolvedValue([{ year: 2026 }]);
  expect(await model.listSeriesYears("user-1")).toEqual([2026]);
  expect(trackedSeries.groupBy).toHaveBeenCalledWith({ by: ["year"], where: { userId: "user-1" } });
});
