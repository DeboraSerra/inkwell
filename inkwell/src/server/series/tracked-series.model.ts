import "server-only";
import { prisma } from "@/server/db";
import type { SeriesDetails } from "@/types/series.type";
import type { Db } from "@/types/server.type";

// Every query is of one reader's series only.

export function listTrackedSeries(userId: string, year: number, db: Db = prisma) {
  return db.trackedSeries.findMany({
    where: { userId, year },
    select: { id: true, name: true, bookCount: true, position: true },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
}

export function findTrackedSeries(userId: string, id: string, db: Db = prisma) {
  return db.trackedSeries.findFirst({ where: { id, userId }, select: { year: true } });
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

export async function deleteTrackedSeries(userId: string, id: string, db: Db = prisma) {
  return (await db.trackedSeries.deleteMany({ where: { id, userId } })).count > 0;
}
