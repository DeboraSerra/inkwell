import { expect, it, vi } from "vitest";
import { findPublicBooks, listPublicBookTitles } from "@/server/books/public-book.model";
import type { Db } from "@/types/server.type";

vi.mock("@/server/db", () => ({ prisma: {} }));

it("only ever reads the shared catalog, without erotica, and nothing about its readers", async () => {
  const findMany = vi.fn().mockResolvedValue([]);
  const db = { book: { findMany } } as unknown as Db;
  await listPublicBookTitles(db);
  await findPublicBooks(["a"], db);
  const [[list], [found]] = findMany.mock.calls;
  expect(list.where).toMatchObject({ ownerId: null, description: { not: null }, genres: { none: { genre: { name: "Erotica" } } } });
  expect(found.where).toEqual({ AND: [list.where, { id: { in: ["a"] } }] });
  for (const field of ["ownerId", "owner", "userBooks", "editions", "replacedIn", "asin", "createdAt"]) expect(found.select).not.toHaveProperty(field);
});
