import "server-only";
import { prisma } from "@/server/db";
import type { StoredMatrixChoice } from "@/types/matrix.type";
import type { Db } from "@/types/server.type";

// Only those between two of these reads.
export function listMatrixChoices(userId: string, readIds: string[], db: Db = prisma): Promise<StoredMatrixChoice[]> {
  return db.matrixChoice.findMany({
    where: { userId, firstReadId: { in: readIds }, secondReadId: { in: readIds } },
    select: { firstReadId: true, secondReadId: true, isFirstLiked: true },
  });
}

// The caller must have checked that both reads are this reader's.
export function saveMatrixChoice(userId: string, { firstReadId, secondReadId, isFirstLiked }: StoredMatrixChoice, db: Db = prisma) {
  return db.matrixChoice.upsert({
    where: { userId_firstReadId_secondReadId: { userId, firstReadId, secondReadId } },
    create: { userId, firstReadId, secondReadId, isFirstLiked },
    update: { isFirstLiked },
  });
}
