import "server-only";
import { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { MonthPick } from "@/types/favorites.type";
import type { Db } from "@/types/server.type";

export function listMonthPicks(userId: string, year: number, db: Db = prisma): Promise<MonthPick[]> {
  return db.monthPick.findMany({ where: { userId, year }, select: { month: true, readId: true } });
}

// Every finished read of these books, from any year, to tell rereads apart.
export function listFinishedReadsOf(userId: string, userBookIds: string[], db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBookId: { in: userBookIds }, userBook: { userId }, outcome: ReadOutcome.FINISHED },
    select: { id: true, userBookId: true, endedAt: true },
  });
}

// The caller must have checked that the read is this reader's.
export function saveMonthPick(userId: string, year: number, { month, readId }: MonthPick, db: Db = prisma) {
  return db.monthPick.upsert({
    where: { userId_year_month: { userId, year, month } },
    create: { userId, year, month, readId },
    update: { readId },
  });
}

export async function listMonthPickYears(userId: string, db: Db = prisma): Promise<number[]> {
  return (await db.monthPick.groupBy({ by: ["year"], where: { userId } })).map(({ year }) => year);
}
