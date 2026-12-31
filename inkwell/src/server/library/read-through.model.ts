import "server-only";
import type { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { NewRead } from "@/types/library.type";
import type { Db } from "@/types/server.type";

// ReadThrough has no userId of its own, so reads are scoped through their book.

// The caller must have checked that these books belong to the user: an insert
// has no row to filter on.
export function createReads(reads: NewRead[], db: Db = prisma) {
  return db.readThrough.createMany({ data: reads });
}

// Open reads (no outcome), newest first, which is all a status change needs
// to look at: it only ever closes the current read. Finished and DNF reads are
// never touched.
export function findChangeableReads(userId: string, userBookIds: string[], db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBookId: { in: userBookIds }, userBook: { userId }, outcome: null },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

export function closeReads(
  userId: string,
  readIds: string[],
  outcome: ReadOutcome,
  endedAt: Date | null,
  db: Db = prisma,
) {
  return db.readThrough.updateMany({
    where: { id: { in: readIds }, userBook: { userId } },
    data: { outcome, endedAt },
  });
}

export function deleteOpenReads(userId: string, userBookIds: string[], db: Db = prisma) {
  return db.readThrough.deleteMany({
    where: { userBookId: { in: userBookIds }, userBook: { userId }, outcome: null },
  });
}

// The read entered most recently, which is the one a status change just
// created. "Latest" by date is decided in the service, from findBookReads.
export function findNewestRead(userId: string, userBookId: string, db: Db = prisma) {
  return db.readThrough.findFirst({
    where: { userBookId, userBook: { userId } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

// Only finished and DNF reads of this book, belonging to this user, are
// deleted; never the current read.
export function deleteBookReads(userId: string, userBookId: string, readIds: string[], db: Db = prisma) {
  return db.readThrough.deleteMany({
    where: { id: { in: readIds }, userBookId, userBook: { userId }, outcome: { not: null } },
  });
}

export function findBookReads(userId: string, userBookId: string, db: Db = prisma) {
  return db.readThrough.findMany({ where: { userBookId, userBook: { userId } } });
}

// Only a read of this book, belonging to this user, is changed. Returns how
// many rows changed, which is 0 for anyone else's read.
export async function updateBookReadDates(
  userId: string,
  userBookId: string,
  readId: string,
  dates: Pick<NewRead, "startedAt" | "startedAtPrecision" | "endedAt" | "endedAtPrecision">,
  db: Db = prisma,
) {
  const { count } = await db.readThrough.updateMany({
    where: { id: readId, userBookId, userBook: { userId } },
    data: dates,
  });
  return count;
}

export function updateReadDates(
  userId: string,
  readId: string,
  dates: Pick<NewRead, "startedAt" | "startedAtPrecision" | "endedAt" | "endedAtPrecision">,
  db: Db = prisma,
) {
  return db.readThrough.updateMany({ where: { id: readId, userBook: { userId } }, data: dates });
}

// Gives every read of a book, and the days read, to another entry of the same reader's (F8).
// The caller must have checked that `toId` is theirs.
export async function moveReads(userId: string, fromId: string, toId: string, db: Db = prisma) {
  await db.readThrough.updateMany({ where: { userBookId: fromId, userBook: { userId } }, data: { userBookId: toId } });
  await db.readingSession.updateMany({ where: { userBookId: fromId, userBook: { userId } }, data: { userBookId: toId } });
}

// Makes one read of two: the days of the first go to the second, and the first goes.
export async function joinReads(userId: string, fromId: string, toId: string, db: Db = prisma) {
  await db.readingSession.updateMany({ where: { readThroughId: fromId, userBook: { userId } }, data: { readThroughId: toId } });
  await db.readThrough.deleteMany({ where: { id: fromId, userBook: { userId } } });
}
