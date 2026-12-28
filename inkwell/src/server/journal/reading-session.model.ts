import "server-only";
import { ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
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
        select: { id: true, startedAt: true, startedAtPrecision: true },
      },
    },
  });
}

export function findFinishedReads(userId: string, userBookId: string, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBookId, userBook: { userId }, outcome: ReadOutcome.FINISHED },
    select: { id: true, startedAt: true, startedAtPrecision: true, endedAt: true, endedAtPrecision: true },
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

// Where a read stood at the end of a day: its last update on or before it.
export function findSessionBy(userId: string, readThroughId: string, date: Date, db: Db = prisma) {
  return db.readingSession.findFirst({
    where: { readThroughId, userBook: { userId }, date: { lte: date } },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: { date: true, percent: true },
  });
}

// The books of a day in the streak log: those read that day, whatever list
// they're on now, and those it can be logged for: Reading, TBR and,
// depending on when they were finished, Finished.
export function listLogBooks(userId: string, date: Date, db: Db = prisma) {
  return db.userBook.findMany({
    where: {
      userId,
      OR: [
        { status: { in: [ReadingStatus.READING, ReadingStatus.TO_READ, ReadingStatus.FINISHED] } },
        { sessions: { some: { date } } },
      ],
    },
    orderBy: [{ book: { title: "asc" } }, { id: "asc" }],
    select: {
      id: true,
      status: true,
      authors: true,
      coverUrl: true,
      book: { select: { title: true, authors: true, coverUrl: true } },
      sessions: { where: { date }, take: 1, select: { id: true } },
      // The reads a day can be saved to: the open one and the finished ones.
      readThroughs: {
        where: { OR: [{ outcome: null }, { outcome: ReadOutcome.FINISHED }] },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { outcome: true, startedAt: true, startedAtPrecision: true, endedAt: true, endedAtPrecision: true },
      },
    },
  });
}

// The books read on some day of a year, with every update up to its end: how much
// was read on a day depends on the updates before it.
export function listYearBooks(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, sessions: { some: { date: { gte: from, lte: to } } } },
    select: {
      id: true,
      book: { select: { title: true } },
      sessions: {
        where: { date: { lte: to } },
        select: { readThroughId: true, date: true, percent: true, createdAt: true },
      },
    },
  });
}

export function deleteDaySessions(userId: string, userBookId: string, date: Date, db: Db = prisma) {
  return db.readingSession.deleteMany({ where: { userBookId, date, userBook: { userId } } });
}

export function findFirstSession(userId: string, readThroughId: string, db: Db = prisma) {
  return db.readingSession.findFirst({
    where: { readThroughId, userBook: { userId } },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    select: { date: true },
  });
}
