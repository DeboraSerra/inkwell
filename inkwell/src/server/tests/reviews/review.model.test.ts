import { beforeEach, expect, it, vi } from "vitest";

const { findMany, findFirst, upsert } = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn(), upsert: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { readThrough: { findMany, findFirst }, review: { upsert } } }));

const { Prisma } = await import("@/generated/prisma/client");
const { findFinishedRead, listReviewedReads, saveRatings, saveText } = await import("@/server/reviews/review.model");

beforeEach(() => vi.resetAllMocks());

it("reads only this reader's finished reads", async () => {
  await listReviewedReads("user-1", ["r1", "r2"]);
  expect(findMany.mock.calls[0][0].where).toEqual({ id: { in: ["r1", "r2"] }, userBook: { userId: "user-1" }, outcome: "FINISHED" });
  await findFinishedRead("user-1", "r1");
  expect(findFirst.mock.calls[0][0].where).toEqual({ id: "r1", userBook: { userId: "user-1" }, outcome: "FINISHED" });
});

it("keeps one review a read", async () => {
  await saveRatings("r1", { rating: 7, spice: 2, formatsRead: ["AUDIO"] });
  expect(upsert).toHaveBeenCalledWith({ where: { readThroughId: "r1" }, create: { readThroughId: "r1", rating: 7, spice: 2, formatsRead: ["AUDIO"] }, update: { rating: 7, spice: 2, formatsRead: ["AUDIO"] } });
});

it("saves the text without the ratings, and takes it back", async () => {
  const body = { type: "doc" as const, content: [] };
  await saveText("r1", body);
  expect(upsert).toHaveBeenCalledWith({ where: { readThroughId: "r1" }, create: { readThroughId: "r1", body }, update: { body } });
  await saveText("r1", null);
  expect(upsert.mock.calls[1][0].update.body).toBe(Prisma.DbNull);
});
