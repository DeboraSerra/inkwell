import "server-only";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// ReadingSession has no userId of its own, so sessions are scoped through
// their book.

// A book with its lengths and its current read, for tracking progress on it.
export function findTrackedBook(userId: string, userBookId: string, db: Db = prisma) {
  return db.userBook.findFirst({
    where: { id: userBookId, userId },
    select: {
      status: true,
      formats: true,
      pageCount: true,
      audioMinutes: true,
      book: { select: { pageCount: true } },
      readThroughs: {
        where: { outcome: null },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 1,
        select: {
          id: true,
          sessions: {
            orderBy: [{ date: "desc" }, { createdAt: "desc" }],
            take: 1,
            select: { date: true, percent: true },
          },
        },
      },
    },
  });
}

// The caller must have checked that the book belongs to the user: an insert
// has no row to filter on.
export function createSession(
  data: {
    userBookId: string;
    readThroughId: string;
    date: Date;
    percent: number;
  },
  db: Db = prisma,
) {
  return db.readingSession.create({ data });
}
