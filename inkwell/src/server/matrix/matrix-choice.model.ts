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

// The books of these reads, with what "Then vs now" says of a year's favorite.
export function listBooksOfReads(userId: string, readIds: string[], db: Db = prisma) {
  const name = { select: { name: true } };
  return db.readThrough.findMany({
    where: { id: { in: readIds }, userBook: { userId } },
    select: {
      id: true,
      userBook: {
        select: {
          id: true,
          coverUrl: true,
          authors: true,
          genre: name,
          genreEdited: true,
          trope: name,
          tropeEdited: true,
          tags: true,
          tagsEdited: true,
          book: {
            select: {
              title: true,
              authors: true,
              coverUrl: true,
              tags: true,
              genres: { select: { source: true, createdAt: true, genre: name } },
              tropes: { select: { source: true, createdAt: true, trope: name } },
            },
          },
        },
      },
    },
  });
}
