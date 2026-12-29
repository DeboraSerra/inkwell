import { expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ matrixChoice: { findMany: vi.fn(), upsert: vi.fn() }, readThrough: { findMany: vi.fn() } }));
vi.mock("@/server/db", () => ({ prisma: db }));

const model = await import("@/server/matrix/matrix-choice.model");

it("reads and saves only this reader's choices, one a pair", async () => {
  await model.listMatrixChoices("user-1", ["r1", "r2"]);
  expect(db.matrixChoice.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: "user-1", firstReadId: { in: ["r1", "r2"] }, secondReadId: { in: ["r1", "r2"] } } }),
  );
  await model.saveMatrixChoice("user-1", { firstReadId: "r1", secondReadId: "r2", isFirstLiked: true });
  expect(db.matrixChoice.upsert).toHaveBeenCalledWith({
    where: { userId_firstReadId_secondReadId: { userId: "user-1", firstReadId: "r1", secondReadId: "r2" } },
    create: { userId: "user-1", firstReadId: "r1", secondReadId: "r2", isFirstLiked: true },
    update: { isFirstLiked: true },
  });
});

it("finds the books of this reader's reads only", async () => {
  await model.listBooksOfReads("user-1", ["r1"]);
  expect(db.readThrough.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: { in: ["r1"] }, userBook: { userId: "user-1" } } }));
});
