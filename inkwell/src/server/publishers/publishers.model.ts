import "server-only";
import { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// The reads this reader finished in a period, first to last, with what's known of their publishers, and their ratings.
export function listPublishedReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: { endedAt: "asc" },
    select: { id: true, review: { select: { rating: true } }, userBook: { select: { id: true, coverUrl: true, publisher: true, book: { select: { title: true, coverUrl: true, authors: true, publisher: true, guessedPublisher: true } } } } },
  });
}
