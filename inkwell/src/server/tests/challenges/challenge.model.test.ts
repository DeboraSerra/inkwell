import { beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  challenge: { findMany: vi.fn(), findFirst: vi.fn(), createManyAndReturn: vi.fn() },
  challengeSquare: { createMany: vi.fn(), updateMany: vi.fn() },
  readThrough: { findMany: vi.fn() },
  $queryRaw: vi.fn(),
}));
vi.mock("@/server/db", () => ({ prisma: db }));

const model = await import("@/server/challenges/challenge.model");
const tx = db as never;

beforeEach(() => vi.resetAllMocks());

it("reads only this reader's challenges and finished reads", async () => {
  const [from, to] = [new Date("2026-01-01"), new Date("2026-12-31")];
  await model.listChallenges("user-1", 2026);
  await model.findChallenge("user-1", "c1");
  await model.listFinishedReads("user-1", from, to);
  expect(db.challenge.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-1", year: 2026 } }));
  expect(db.challenge.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "c1", userId: "user-1" } }));
  expect(db.readThrough.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: from, lte: to } } }),
  );
});

it("holds and changes only this reader's", async () => {
  await model.lockChallenge("user-1", "c1", tx);
  const [sql, ...values] = db.$queryRaw.mock.calls[0];
  expect(sql.join("?")).toContain('"id" = ? AND "userId" = ? FOR UPDATE');
  expect(values).toEqual(["c1", "user-1"]);
  await model.updateSquare("user-1", "c1", 4, { readId: "r1", keptEmpty: false }, tx);
  expect(db.challengeSquare.updateMany).toHaveBeenCalledWith({
    where: { challengeId: "c1", place: 4, challenge: { userId: "user-1" } },
    data: { readId: "r1", keptEmpty: false },
  });
});

it("creates one with its squares as this reader's, and none when the year has it", async () => {
  db.challenge.createManyAndReturn.mockResolvedValueOnce([{ id: "c1" }]).mockResolvedValueOnce([]);
  const create = () => model.createChallenge("user-1", { year: 2026, kind: "ALPHABET", userId: "user-2" } as never, [{ place: 1, asks: "A" }], tx);
  expect(await create()).toEqual({ id: "c1" });
  expect(db.challenge.createManyAndReturn).toHaveBeenCalledWith(
    expect.objectContaining({ data: [{ year: 2026, kind: "ALPHABET", userId: "user-1" }], skipDuplicates: true }),
  );
  expect(await create()).toBeNull();
  expect(db.challengeSquare.createMany.mock.calls).toEqual([[{ data: [{ challengeId: "c1", place: 1, asks: "A" }] }]]);
});
