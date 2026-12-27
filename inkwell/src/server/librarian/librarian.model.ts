import "server-only";
import { ReadingStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

const tbr = (userId: string) => ({ userId, status: ReadingStatus.TO_READ });

export function listTbrIds(userId: string, db: Db = prisma) {
  return db.userBook.findMany({ where: tbr(userId), select: { id: true }, orderBy: { id: "asc" } });
}

const named = { select: { name: true } } as const;
const attached = { source: true, createdAt: true } as const;

// The TBR with what the questions ask about.
export function listTbrBooks(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: tbr(userId),
    select: {
      id: true,
      formats: true,
      authors: true,
      genre: named,
      genreEdited: true,
      trope: named,
      tropeEdited: true,
      tags: true,
      tagsEdited: true,
      book: {
        select: {
          title: true,
          authors: true,
          lengthCategory: true,
          tags: true,
          genres: { select: { ...attached, genre: named } },
          tropes: { select: { ...attached, trope: named } },
        },
      },
    },
    orderBy: { id: "asc" },
  });
}

// The TBR to choose the dice's books from.
export function listTbrCovers(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: tbr(userId),
    select: {
      id: true,
      authors: true,
      coverUrl: true,
      book: { select: { title: true, authors: true, coverUrl: true } },
    },
    orderBy: [{ book: { title: "asc" } }, { id: "asc" }],
  });
}
