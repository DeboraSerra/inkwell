import "server-only";
import { prisma } from "@/server/db";
import type { NotebookCover } from "@/types/journal.type";
import type { Db } from "@/types/server.type";

// What a reader made of a year's notebook. There's no row until they change something.
export function findNotebook(userId: string, year: number, db: Db = prisma) {
  return db.notebook.findUnique({
    where: { userId_year: { userId, year } },
    select: { coverMessage: true },
  });
}

export function saveCoverMessage(userId: string, { year, message }: NotebookCover, db: Db = prisma) {
  return db.notebook.upsert({
    where: { userId_year: { userId, year } },
    create: { userId, year, coverMessage: message },
    update: { coverMessage: message },
  });
}
