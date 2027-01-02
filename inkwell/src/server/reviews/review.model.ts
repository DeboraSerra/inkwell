import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { ReviewAnswers, ReviewText } from "@/types/reviews.type";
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
      review: { select: { rating: true, spice: true, formatsRead: true, body: true } },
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

// The caller must have checked that the read is this reader's.
export function saveRatings(readThroughId: string, { rating, spice, formatsRead }: ReviewAnswers, db: Db = prisma) {
  return db.review.upsert({ where: { readThroughId }, create: { readThroughId, rating, spice, formatsRead }, update: { rating, spice, formatsRead } });
}

// Null takes it back. The caller must have checked that the read is this reader's.
export function saveText(readThroughId: string, text: ReviewText | null, db: Db = prisma) {
  const body = text ?? Prisma.DbNull;
  return db.review.upsert({ where: { readThroughId }, create: { readThroughId, body }, update: { body } });
}
