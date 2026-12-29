import "server-only";
import { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// The reads given up on in a period, and those with no end date too if `hasUndated`, with
// each one's last update.
export function listGivenUpReads(userId: string, from: Date, to: Date, hasUndated: boolean, db: Db = prisma) {
  const inPeriod = { endedAt: { gte: from, lte: to } };
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.DNF, OR: hasUndated ? [inPeriod, { endedAt: null }] : [inPeriod] },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      startedAt: true,
      startedAtPrecision: true,
      endedAt: true,
      endedAtPrecision: true,
      userBook: { select: { id: true, book: { select: { title: true } } } },
      sessions: { orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 1, select: { percent: true } },
      epitaph: { select: { text: true } },
    },
  });
}

// When each of this reader's reads given up on ended.
export function listGivenUpDates(userId: string, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.DNF, endedAt: { not: null } },
    select: { endedAt: true },
  });
}
