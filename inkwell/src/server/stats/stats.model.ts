import "server-only";
import { ReadingStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// Read-only queries for the dashboard. Every one filters by the user's id.

// Every book on the Reading list, with only what the dashboard shows and what
// ordering by the current read's start needs.
export function listReadingBooks(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, status: ReadingStatus.READING },
    select: {
      id: true,
      addedAt: true,
      authors: true,
      coverUrl: true,
      book: { select: { title: true, authors: true, coverUrl: true } },
      readThroughs: {
        select: { outcome: true, startedAt: true, endedAt: true, createdAt: true },
      },
    },
  });
}
