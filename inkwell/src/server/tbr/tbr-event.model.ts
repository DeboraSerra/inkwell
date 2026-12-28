import "server-only";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";
import type { NewTbrEvent } from "@/types/tbr.type";

// The caller must have checked that these books belong to the user: an insert
// has no row to filter on.
export function createTbrEvents(userId: string, events: NewTbrEvent[], db: Db = prisma) {
  return db.tbrEvent.createMany({ data: events.map((event) => ({ ...event, userId })) });
}

// All of a reader's, oldest first, each with when they got and added its book.
export function listTbrEvents(userId: string, db: Db = prisma) {
  return db.tbrEvent.findMany({
    where: { userId },
    select: {
      userBookId: true,
      date: true,
      formatsBefore: true,
      formatsAfter: true,
      reason: true,
      userBook: { select: { acquiredAt: true, acquiredAtPrecision: true, addedAt: true } },
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });
}
