import "server-only";
import { prisma } from "@/server/db";
import { ReadOutcome } from "@/generated/prisma/enums";
import type { SeriesDetails, SquareChoice } from "@/types/series.type";
import type { Db, Tx } from "@/types/server.type";

// Every query is of one reader's series only.

export function listTrackedSeries(userId: string, year: number, db: Db = prisma) {
  return db.trackedSeries.findMany({
    where: { userId, year },
    select: {
      id: true,
      name: true,
      bookCount: true,
      position: true,
      books: {
        select: {
          square: true,
          userBook: {
            select: {
              id: true,
              status: true,
              book: { select: { title: true } },
              readThroughs: { where: { outcome: ReadOutcome.FINISHED }, select: { id: true, endedAt: true }, orderBy: { endedAt: "desc" } },
            },
          },
        },
        orderBy: { square: "asc" },
      },
    },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
}

// Holds a series until the transaction ends, so its number of books and the
// squares in use can't be changed apart.
export function lockTrackedSeries(userId: string, id: string, tx: Tx) {
  return tx.$queryRaw`SELECT 1 FROM "TrackedSeries" WHERE "id" = ${id} AND "userId" = ${userId} FOR UPDATE`;
}

// Holds the reader's lists, so two presses can't bring the same series twice. It
// doesn't keep others from adding rows that point to the reader.
export function lockSeriesLists(userId: string, tx: Tx) {
  return tx.$queryRaw`SELECT 1 FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE`;
}

// The years this reader tracks any series in.
export async function listSeriesYears(userId: string, db: Db = prisma): Promise<number[]> {
  return (await db.trackedSeries.groupBy({ by: ["year"], where: { userId } })).map(({ year }) => year);
}

export function findTrackedSeries(userId: string, id: string, db: Db = prisma) {
  return db.trackedSeries.findFirst({ where: { id, userId }, select: { year: true, bookCount: true } });
}

export function createTrackedSeries(
  userId: string,
  series: SeriesDetails & { year: number; position: number },
  db: Db = prisma,
) {
  return db.trackedSeries.create({ data: { ...series, userId }, select: { id: true } });
}

export async function updateTrackedSeries(userId: string, id: string, { name, bookCount }: SeriesDetails, db: Db = prisma) {
  return (await db.trackedSeries.updateMany({ where: { id, userId }, data: { name, bookCount } })).count > 0;
}

// Puts these books in a series' squares, and no others. The caller must have
// checked that the series and the books are the reader's: an insert has no row to
// filter on.
export async function replaceSeriesBooks(userId: string, seriesId: string, choices: SquareChoice[], tx: Tx) {
  await tx.trackedSeriesBook.deleteMany({ where: { seriesId, series: { userId } } });
  if (choices.length === 0) return;
  await tx.trackedSeriesBook.createMany({ data: choices.map(({ square, bookId }) => ({ seriesId, square, userBookId: bookId })) });
}

export function updateBookCount(userId: string, id: string, bookCount: number, tx: Tx) {
  return tx.trackedSeries.updateMany({ where: { id, userId }, data: { bookCount } });
}

// Gives a library book's squares to another, but not in a series that has both.
export function moveSeriesBook(userId: string, fromId: string, toId: string, tx: Tx) {
  return tx.trackedSeriesBook.updateMany({
    where: { userBookId: fromId, series: { userId, books: { none: { userBookId: toId } } } },
    data: { userBookId: toId },
  });
}

export async function deleteTrackedSeries(userId: string, id: string, db: Db = prisma) {
  return (await db.trackedSeries.deleteMany({ where: { id, userId } })).count > 0;
}
