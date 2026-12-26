import "server-only";
import { ReadingStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

const tbr = (userId: string) => ({ userId, status: ReadingStatus.TO_READ });

export function listTbrIds(userId: string, db: Db = prisma) {
  return db.userBook.findMany({ where: tbr(userId), select: { id: true }, orderBy: { id: "asc" } });
}

export function countTbr(userId: string, db: Db = prisma) {
  return db.userBook.count({ where: tbr(userId) });
}
