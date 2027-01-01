import { beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  challenge: { findMany: vi.fn(), findFirst: vi.fn(), createManyAndReturn: vi.fn(), deleteMany: vi.fn(), updateMany: vi.fn(), groupBy: vi.fn() },
  challengeSquare: { createMany: vi.fn(), updateMany: vi.fn() },
  readThrough: { findMany: vi.fn() },
  userBook: { findMany: vi.fn() },
}));
vi.mock("@/server/db", () => ({ prisma: db }));

const model = await import("@/server/challenges/challenge.model");
const tx = db as never;

beforeEach(() => vi.resetAllMocks());

it("reads only this reader's challenges and finished reads", async () => {
  const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
  await model.listChallenges("user-1", 2026);
  await model.listStarted("user-1", 2026);
  await model.findChallenge("user-1", "c1");
  await model.listFinishedReads("user-1", from, to);
  expect(db.challenge.findMany).toHaveBeenCalledTimes(2);
  for (const [query] of db.challenge.findMany.mock.calls) expect(query.where).toEqual({ userId: "user-1", year: 2026 });
  expect(db.challenge.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "c1", userId: "user-1" } }));
  expect(db.readThrough.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } } }),
  );
});

it("creates one with its squares as this reader's, and none when the year has it", async () => {
  db.challenge.createManyAndReturn.mockResolvedValueOnce([{ id: "c1" }]).mockResolvedValueOnce([]);
  const create = () => model.createChallenge("user-1", { year: 2026, kind: "BINGO", genre: "", number: 2, shape: "CAT", userId: "user-2" } as never, [{ place: 1, asks: "A" }], tx);
  expect(await create()).toEqual({ id: "c1" });
  expect(db.challenge.createManyAndReturn).toHaveBeenCalledWith(
    expect.objectContaining({ data: [{ year: 2026, kind: "BINGO", genre: "", number: 2, shape: "CAT", userId: "user-1" }], skipDuplicates: true }),
  );
  expect(await create()).toBeNull();
  expect(db.challengeSquare.createMany.mock.calls).toEqual([[{ data: [{ challengeId: "c1", place: 1, asks: "A" }] }]]);
});

it("removes only this reader's, and suggests only from their TBR", async () => {
  db.challenge.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  expect([await model.deleteChallenge("user-1", "c1"), await model.deleteChallenge("user-1", "c1")]).toEqual([true, false]);
  expect(db.challenge.deleteMany).toHaveBeenCalledWith({ where: { id: "c1", userId: "user-1" } });
  await model.listTbrBooks("user-1");
  expect(db.userBook.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-1", status: "TO_READ" } }));
});

it("lists the authors of this reader's started books, their own names first", async () => {
  db.userBook.findMany.mockResolvedValueOnce([{ authors: ["Own"], book: { authors: ["Catalog"] } }, { authors: [], book: { authors: ["Ann Lee", "Bo Ek"] } }]);
  expect(await model.listKnownAuthors("user-1")).toEqual(["Own", "Ann Lee", "Bo Ek"]);
  expect(db.userBook.findMany).toHaveBeenLastCalledWith(
    expect.objectContaining({ where: { userId: "user-1", OR: [{ status: { notIn: ["TO_READ", "WISHLIST"] } }, { readThroughs: { some: {} } }] } }),
  );
});

it("changes the look of only this reader's", async () => {
  db.challenge.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  expect([await model.updateLook("user-1", "c1", "TITLES"), await model.updateLook("user-1", "c1", "TITLES")]).toEqual([true, false]);
  expect(db.challenge.updateMany).toHaveBeenCalledWith({ where: { id: "c1", userId: "user-1" }, data: { look: "TITLES" } });
});

it("changes a square of only this reader's, while it's as it was read", async () => {
  db.challengeSquare.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  const change = { readId: "r2", keptEmpty: false, passedOver: ["r1"] };
  expect([await model.changeSquare("user-1", "c1", 3, null, change), await model.changeSquare("user-1", "c1", 3, null, change)]).toEqual([true, false]);
  expect(db.challengeSquare.updateMany).toHaveBeenCalledWith({ where: { challengeId: "c1", place: 3, readId: null, keptEmpty: false, challenge: { userId: "user-1" } }, data: change });
});

it("knows the years only this reader has any in", async () => {
  db.challenge.groupBy.mockResolvedValue([{ year: 2025 }, { year: 2026 }]);
  expect(await model.listChallengeYears("user-1")).toEqual([2025, 2026]);
  expect(db.challenge.groupBy).toHaveBeenCalledWith({ by: ["year"], where: { userId: "user-1" } });
});
