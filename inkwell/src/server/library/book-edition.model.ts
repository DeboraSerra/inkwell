import "server-only";
import { prisma } from "@/server/db";
import type { EntryEdition } from "@/types/library.type";
import type { Db } from "@/types/server.type";

export function findEditions(userId: string, userBookId: string, db: Db = prisma) {
  return db.bookEdition.findMany({
    where: { userId, userBookId },
    orderBy: { position: "asc" },
    select: { bookId: true, formats: true, language: true },
  });
}

export function findEditionsWithBooks(userId: string, userBookId: string, db: Db = prisma) {
  return db.bookEdition.findMany({ where: { userId, userBookId }, orderBy: { position: "asc" }, include: { book: true } });
}

// Sets an entry's editions, in this order; none leaves only the entry's own book. The caller
// must have locked the entry and checked that it's the reader's.
export async function setEditions(userId: string, userBookId: string, editions: EntryEdition[], db: Db = prisma) {
  await db.bookEdition.deleteMany({ where: { userId, userBookId } });
  if (editions.length === 0) return;
  await db.bookEdition.createMany({
    data: editions.map(({ bookId, formats, language }, position) => ({ userId, userBookId, bookId, formats, language, position })),
  });
}
