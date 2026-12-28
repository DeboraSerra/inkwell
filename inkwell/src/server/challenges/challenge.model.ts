import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { type ChallengeKind, type ChallengeLook, ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { StoredSquare } from "@/types/challenges.type";
import type { Db, Tx } from "@/types/server.type";

// Every query is of one reader's challenges only.

const CARD = {
  id: true,
  year: true,
  kind: true,
  look: true,
  genre: true,
  squares: { select: { place: true, asks: true }, orderBy: { place: "asc" } },
} as const;

// The order of their pages: by kind, then as they were started.
const ORDER: Prisma.ChallengeOrderByWithRelationInput[] = [{ kind: "asc" }, { createdAt: "asc" }, { id: "asc" }];

// A library book's genre and trope: the reader's own, and the catalog's.
const TOPICS = { genreEdited: true, genre: { select: { name: true } }, tropeEdited: true, trope: { select: { name: true } } } as const;
const CATALOG_TOPICS = {
  genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } },
  tropes: { select: { source: true, createdAt: true, trope: { select: { name: true } } } },
} as const;

export function listChallenges(userId: string, year: number, db: Db = prisma) {
  return db.challenge.findMany({ where: { userId, year }, select: CARD, orderBy: ORDER });
}

// Only which ones there are, in the same order.
export function listStarted(userId: string, year: number, db: Db = prisma) {
  return db.challenge.findMany({ where: { userId, year }, select: { id: true, kind: true, genre: true }, orderBy: ORDER });
}

export function findChallenge(userId: string, id: string, db: Db = prisma) {
  return db.challenge.findFirst({ where: { id, userId }, select: CARD });
}

// Null when the year already has one of that kind and genre.
export async function createChallenge(
  userId: string,
  challenge: { year: number; kind: ChallengeKind; genre: string },
  squares: StoredSquare[],
  tx: Tx,
) {
  const [created] = await tx.challenge.createManyAndReturn({
    data: [{ year: challenge.year, kind: challenge.kind, genre: challenge.genre, userId }],
    skipDuplicates: true,
    select: { id: true },
  });
  if (!created) return null;
  await tx.challengeSquare.createMany({ data: squares.map(({ place, asks }) => ({ challengeId: created.id, place, asks })) });
  return created;
}

export async function updateLook(userId: string, id: string, look: ChallengeLook, db: Db = prisma) {
  return (await db.challenge.updateMany({ where: { id, userId }, data: { look } })).count > 0;
}

export async function deleteChallenge(userId: string, id: string, db: Db = prisma) {
  return (await db.challenge.deleteMany({ where: { id, userId } })).count > 0;
}

// The finished reads that can fill squares, in the order they were finished.
export function listFinishedReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: [{ endedAt: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      userBook: { select: { id: true, coverUrl: true, ...TOPICS, book: { select: { title: true, coverUrl: true, ...CATALOG_TOPICS } } } },
    },
  });
}

export function listTbrBooks(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, status: ReadingStatus.TO_READ },
    select: {
      id: true,
      authors: true,
      coverUrl: true,
      ...TOPICS,
      book: { select: { title: true, authors: true, coverUrl: true, ...CATALOG_TOPICS } },
    },
  });
}
