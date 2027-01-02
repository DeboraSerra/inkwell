import { expect, it, vi } from "vitest";

const prisma = vi.hoisted(() => ({ readThrough: { findMany: vi.fn() }, userBook: { findMany: vi.fn() } }));
vi.mock("@/server/db", () => ({ prisma }));

const { getAuthors } = await import("@/server/authors/authors.service");
const book = { title: "Dune", authors: ["Theirs"], coverUrl: "https://a/catalog.jpg" };

it("reads only this reader's finished reads of the year and TBR, their own details before the catalog's", async () => {
  prisma.readThrough.findMany.mockResolvedValue([
    { id: "r1", review: null, userBook: { id: "b1", authors: ["Mine"], coverUrl: "https://a/own.jpg", book } },
    { id: "r2", review: { rating: null }, userBook: { id: "b2", authors: [], coverUrl: null, book } },
  ]);
  prisma.userBook.findMany.mockResolvedValue([{ id: "b3", authors: ["Mine"], coverUrl: null, book }]);
  await expect(getAuthors("user-1", 2025)).resolves.toEqual([
    { name: "Mine", count: 1, finished: [{ id: "b1", title: "Dune", coverUrl: "https://a/own.jpg", readId: "r1" }], tbr: [{ id: "b3", title: "Dune", coverUrl: "https://a/catalog.jpg" }] },
    { name: "Theirs", count: 1, finished: [{ id: "b2", title: "Dune", coverUrl: "https://a/catalog.jpg", readId: "r2" }], tbr: [] },
  ]);
  expect(prisma.readThrough.findMany.mock.calls[0][0].where).toEqual({ userBook: { userId: "user-1" }, outcome: "FINISHED", endedAt: { gte: new Date("2025-01-01"), lte: expect.any(Date) } });
  expect(prisma.userBook.findMany.mock.calls[0][0].where).toEqual({ userId: "user-1", status: "TO_READ" });
});

it("puts the best rated of those with as many books first", async () => {
  prisma.readThrough.findMany.mockResolvedValue([["Ann", null], ["Bea", 4], ["Cleo", 10]].map(([name, rating]) => ({ review: rating && { rating }, userBook: { id: name, authors: [name], coverUrl: null, book } })));
  prisma.userBook.findMany.mockResolvedValue([]);
  expect((await getAuthors("user-1", 2025)).map(({ name }) => name)).toEqual(["Cleo", "Bea", "Ann"]);
});
