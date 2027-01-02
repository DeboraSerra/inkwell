import "server-only";
import { DatePrecision, ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";
import type { MonthDates } from "@/types/stats.type";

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
      formats: true,
      pageCount: true,
      audioMinutes: true,
      trackBy: true,
      book: { select: { title: true, authors: true, coverUrl: true, pageCount: true } },
      readThroughs: {
        select: {
          outcome: true,
          startedAt: true,
          endedAt: true,
          createdAt: true,
          // The latest update, which is where the reader is.
          sessions: {
            orderBy: [{ date: "desc" }, { createdAt: "desc" }],
            take: 1,
            select: { percent: true, date: true },
          },
        },
      },
    },
  });
}

// Every day this reader read something, on any book, newest first.
export function listReadingDays(userId: string, db: Db = prisma) {
  return db.readingSession.groupBy({ by: ["date"], where: { userBook: { userId } }, orderBy: { date: "desc" } });
}

// Finished reads that ended on these days, both included, so a reread counts
// again. A date known only by its month or year is kept as that period's first day.
export function countFinishedReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.count({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
  });
}

// The books logged as read on a day of a month, with those days and the ones
// they were finished on.
export function listMonthBooks(userId: string, { from, to }: MonthDates, db: Db = prisma) {
  const inMonth = { gte: from, lte: to };
  const finished = { outcome: ReadOutcome.FINISHED, endedAt: inMonth, endedAtPrecision: DatePrecision.DAY };
  return db.userBook.findMany({
    where: { userId, sessions: { some: { date: inMonth } } },
    select: {
      id: true,
      coverUrl: true,
      book: { select: { title: true, coverUrl: true } },
      sessions: { where: { date: inMonth }, select: { date: true } },
      readThroughs: { where: finished, select: { endedAt: true } },
    },
  });
}

// The finished reads that ended on these days, in order, with their books.
// Those with only a year known can't be placed in a month, so they're left out.
export function listFinishedReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: {
      userBook: { userId },
      outcome: ReadOutcome.FINISHED,
      endedAt: { gte: from, lte: to },
      endedAtPrecision: { not: DatePrecision.YEAR },
    },
    orderBy: [{ endedAt: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      endedAt: true,
      userBook: { select: { id: true, coverUrl: true, book: { select: { title: true, coverUrl: true } } } },
    },
  });
}

// The formats each finished read counts in (formats-read.rules.ts). The same reads as countFinishedReads.
export function listFinishedFormats(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    select: { review: { select: { formatsRead: true } }, userBook: { select: { formats: true } } },
  });
}

// The genres of each finished read's book, the reader's own and the catalog's.
// The same reads as countFinishedReads.
export function listFinishedGenres(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    select: {
      userBook: {
        select: {
          genreEdited: true,
          genre: { select: { name: true } },
          book: { select: { genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } } } },
        },
      },
    },
  });
}

// The genres of each book the reader owns, in any format: their own and the catalog's.
export function listOwnedGenres(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, formats: { isEmpty: false } },
    select: {
      genreEdited: true,
      genre: { select: { name: true } },
      book: { select: { genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } } } },
    },
  });
}

// When the reader got each book they own, in any format, and added it (11i3).
export function listOwnedBooks(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, formats: { isEmpty: false } },
    select: { acquiredAt: true, addedAt: true, formats: true },
  });
}

// The authors of each finished read's book, the reader's own and the catalog's,
// the latest read first. The same reads as countFinishedReads.
export function listFinishedAuthors(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: [{ endedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    select: { userBook: { select: { authors: true, book: { select: { authors: true } } } } },
  });
}

// Each finished read's book with its page count, the reader's own details and the
// catalog's. The same reads as countFinishedReads.
export function listFinishedPages(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    select: {
      userBook: {
        select: {
          id: true,
          coverUrl: true,
          pageCount: true,
          book: { select: { title: true, coverUrl: true, pageCount: true } },
        },
      },
    },
  });
}

// What "Then vs now" compares of each finished read (11i4). The same reads as
// countFinishedReads.
export function listComparedReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    select: {
      endedAt: true,
      endedAtPrecision: true,
      review: { select: { formatsRead: true } },
      userBook: {
        select: {
          id: true,
          coverUrl: true,
          pageCount: true,
          formats: true,
          genreEdited: true,
          genre: { select: { name: true } },
          book: {
            select: {
              title: true,
              coverUrl: true,
              pageCount: true,
              genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });
}

// What the year in numbers counts of each finished read (11i2), with every finished read of
// its book, to tell rereads. The same reads as countFinishedReads.
export function listNumberedReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    select: {
      id: true,
      endedAt: true,
      endedAtPrecision: true,
      review: { select: { formatsRead: true } },
      userBook: {
        select: {
          id: true,
          coverUrl: true,
          pageCount: true,
          formats: true,
          book: { select: { title: true, coverUrl: true, pageCount: true } },
          readThroughs: { where: { outcome: ReadOutcome.FINISHED }, select: { id: true, endedAt: true } },
        },
      },
    },
  });
}

// What the year's records compare of each finished read (11i8), the first finished first, with
// every read of its book, to tell the first. The same reads as countFinishedReads.
export function listRecordReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: [{ endedAt: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      startedAt: true,
      startedAtPrecision: true,
      endedAt: true,
      endedAtPrecision: true,
      userBook: {
        select: {
          id: true,
          coverUrl: true,
          pageCount: true,
          authors: true,
          acquiredAt: true,
          acquiredAtPrecision: true,
          book: { select: { title: true, coverUrl: true, pageCount: true, authors: true } },
          readThroughs: { select: { id: true, startedAt: true, endedAt: true } },
        },
      },
    },
  });
}

// The books with progress logged in a year, with every update up to its end: how much was
// read on a day depends on the updates before it.
export function listRecordBooks(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, sessions: { some: { date: { gte: from, lte: to } } } },
    select: {
      id: true,
      coverUrl: true,
      pageCount: true,
      book: { select: { title: true, coverUrl: true, pageCount: true } },
      sessions: {
        where: { date: { lte: to } },
        select: { readThroughId: true, date: true, percent: true, createdAt: true },
      },
    },
  });
}

// What the mosaic colors of each finished read, in the order they were finished.
// The same reads as countFinishedReads.
export function listMosaicReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: [{ endedAt: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      startedAt: true,
      startedAtPrecision: true,
      endedAt: true,
      endedAtPrecision: true,
      userBook: {
        select: {
          id: true,
          pageCount: true,
          genreEdited: true,
          genre: { select: { name: true } },
          book: {
            select: {
              title: true,
              pageCount: true,
              genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });
}

// When this reader first finished a book, by the dates known.
export function findFirstFinished(userId: string, db: Db = prisma) {
  return db.readThrough.findFirst({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { not: null } },
    orderBy: { endedAt: "asc" },
    select: { endedAt: true },
  });
}

// Every update of the reads with one since a day: how much was read on a day
// depends on where the reader was before it.
export function listSessionsOfReadsSince(userId: string, since: Date, db: Db = prisma) {
  return db.readingSession.findMany({
    where: { userBook: { userId }, readThrough: { sessions: { some: { date: { gte: since } } } } },
    select: { readThroughId: true, date: true, percent: true, createdAt: true },
  });
}

// When each finished read of this reader ended, and how much of the date is known.
export function listFinishedDates(userId: string, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { not: null } },
    select: { endedAt: true, endedAtPrecision: true },
  });
}
