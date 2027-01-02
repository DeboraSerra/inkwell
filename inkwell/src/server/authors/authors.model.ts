import "server-only";
import { ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { AuthoredBook } from "@/types/drawers.type";
import type { Db } from "@/types/server.type";

const BOOK = { id: true, authors: true, coverUrl: true, book: { select: { title: true, authors: true, coverUrl: true } } } as const;

// The reader's own details before the catalog's.
const toBook = ({ id, authors, coverUrl, book }: Omit<AuthoredBook, "title"> & { book: Omit<AuthoredBook, "id"> }): AuthoredBook => ({
  id,
  title: book.title,
  coverUrl: coverUrl ?? book.coverUrl,
  authors: authors.length ? authors : book.authors,
});

// The reads this reader finished in a period, first to last, with their books' authors and ratings.
export async function listAuthoredReads(userId: string, from: Date, to: Date, db: Db = prisma): Promise<AuthoredBook[]> {
  const reads = await db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: { endedAt: "asc" },
    select: { id: true, review: { select: { rating: true } }, userBook: { select: BOOK } },
  });
  return reads.map(({ id, review, userBook }) => ({ ...toBook(userBook), readId: id, rating: review?.rating ?? null }));
}

export async function listAuthoredTbr(userId: string, db: Db = prisma): Promise<AuthoredBook[]> {
  return (await db.userBook.findMany({ where: { userId, status: ReadingStatus.TO_READ }, select: BOOK })).map(toBook);
}
