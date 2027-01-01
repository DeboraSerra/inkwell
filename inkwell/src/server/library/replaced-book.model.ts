import "server-only";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// The caller must have checked that the entry is the reader's: an insert has no row to
// filter on.
export function createReplacedBook(
  userId: string,
  replaced: { userBookId: string; bookId: string | null; dedupeKey: string },
  db: Db = prisma,
) {
  return db.replacedBook.create({ data: { ...replaced, userId } });
}

// What was replaced with one entry goes to another, when they're merged.
export function moveReplacedBooks(userId: string, fromId: string, toId: string, db: Db = prisma) {
  return db.replacedBook.updateMany({ where: { userId, userBookId: fromId }, data: { userBookId: toId } });
}

// The last replacement of a shared book, or of a document by its key.
export function findReplacedBook(userId: string, replaced: { bookId: string } | { bookId: null; dedupeKey: string }, db: Db = prisma) {
  return db.replacedBook.findFirst({
    where: { ...replaced, userId },
    orderBy: { createdAt: "desc" },
    select: { userBook: { select: { bookId: true } } },
  });
}
