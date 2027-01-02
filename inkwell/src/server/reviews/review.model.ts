import "server-only";
import { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// These reads of the reader's, only those finished, with their books.
export function listReviewedReads(userId: string, readIds: string[], db: Db = prisma) {
  return db.readThrough.findMany({
    where: { id: { in: readIds }, userBook: { userId }, outcome: ReadOutcome.FINISHED },
    select: {
      id: true,
      startedAt: true,
      startedAtPrecision: true,
      endedAt: true,
      endedAtPrecision: true,
      userBook: {
        select: {
          authors: true,
          coverUrl: true,
          pageCount: true,
          audioMinutes: true,
          formats: true,
          genreEdited: true,
          genre: { select: { name: true } },
          book: {
            select: {
              title: true,
              authors: true,
              coverUrl: true,
              pageCount: true,
              publishedYear: true,
              genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });
}

// When a finished read of the reader's ended.
export function findFinishedRead(userId: string, readId: string, db: Db = prisma) {
  return db.readThrough.findFirst({
    where: { id: readId, userBook: { userId }, outcome: ReadOutcome.FINISHED },
    select: { endedAt: true },
  });
}
