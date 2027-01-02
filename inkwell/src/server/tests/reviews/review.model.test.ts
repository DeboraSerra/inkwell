import { beforeEach, expect, it, vi } from "vitest";

const { findMany, findFirst } = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { readThrough: { findMany, findFirst } } }));

const { findFinishedRead, listReviewedReads } = await import("@/server/reviews/review.model");

beforeEach(() => vi.resetAllMocks());

it("reads only this reader's finished reads", async () => {
  await listReviewedReads("user-1", ["r1", "r2"]);
  expect(findMany.mock.calls[0][0].where).toEqual({ id: { in: ["r1", "r2"] }, userBook: { userId: "user-1" }, outcome: "FINISHED" });
  await findFinishedRead("user-1", "r1");
  expect(findFirst.mock.calls[0][0].where).toEqual({ id: "r1", userBook: { userId: "user-1" }, outcome: "FINISHED" });
});
