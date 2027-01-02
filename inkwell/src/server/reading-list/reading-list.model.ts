import "server-only";
import { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// The reads finished in a period, with their books: the same ones as
// stats.model.countFinishedReads, which decides the list's pages.
export function listReadsFinished(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      startedAt: true,
      startedAtPrecision: true,
      endedAt: true,
      endedAtPrecision: true,
      review: { select: { rating: true, formatsRead: true } },
      userBook: { select: { id: true, authors: true, formats: true, book: { select: { title: true, authors: true } } } },
    },
  });
}
