import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { type BingoShape, type ChallengeFormat, type ChallengeKind, type ChallengeLook, ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { SquareChange, StoredSquare } from "@/types/challenges.type";
import type { Db, Tx } from "@/types/server.type";

// Every query is of one reader's challenges only.

const CARD = {
  id: true,
  year: true,
  kind: true,
  look: true,
  genre: true,
  name: true,
  format: true,
  number: true,
  shape: true,
  squares: { select: { place: true, asks: true, readId: true, keptEmpty: true, passedOver: true }, orderBy: { place: "asc" } },
} as const;

// The order of their pages: by kind, then as they were started.
const ORDER: Prisma.ChallengeOrderByWithRelationInput[] = [{ kind: "asc" }, { createdAt: "asc" }, { id: "asc" }];

// What decides whether a library book fits a square: the reader's own details, and the catalog's.
const DETAILS = {
  genreEdited: true,
  genre: { select: { name: true } },
  tropeEdited: true,
  trope: { select: { name: true } },
  tagsEdited: true,
  tags: true,
  authors: true,
  formats: true,
  acquiredAt: true,
  acquiredAtPrecision: true,
  readThroughs: { where: { outcome: ReadOutcome.FINISHED }, select: { id: true, endedAt: true } },
} as const;
const CATALOG_DETAILS = {
  title: true,
  authors: true,
  coverUrl: true,
  lengthCategory: true,
  tags: true,
  genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } },
  tropes: { select: { source: true, createdAt: true, trope: { select: { name: true } } } },
} as const;

export function listChallenges(userId: string, year: number, db: Db = prisma) {
  return db.challenge.findMany({ where: { userId, year }, select: CARD, orderBy: ORDER });
}

// Only which ones there are, in the same order.
export function listStarted(userId: string, year: number, db: Db = prisma) {
  return db.challenge.findMany({ where: { userId, year }, select: { id: true, kind: true, genre: true, name: true }, orderBy: ORDER });
}

// The years this reader started any challenge in.
export async function listChallengeYears(userId: string, db: Db = prisma): Promise<number[]> {
  return (await db.challenge.groupBy({ by: ["year"], where: { userId } })).map(({ year }) => year);
}

export function findChallenge(userId: string, id: string, db: Db = prisma) {
  return db.challenge.findFirst({ where: { id, userId }, select: CARD });
}

// Null when the year already has one of that kind, genre and number.
export async function createChallenge(
  userId: string,
  challenge: { year: number; kind: ChallengeKind; genre: string; name?: string; format?: ChallengeFormat; number: number; shape: BingoShape | null },
  squares: StoredSquare[],
  tx: Tx,
) {
  const [created] = await tx.challenge.createManyAndReturn({
    data: [{ year: challenge.year, kind: challenge.kind, genre: challenge.genre, name: challenge.name, format: challenge.format, number: challenge.number, shape: challenge.shape, userId }],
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

// Only a square still as it was read: `from` is the read stored on it. False once changed.
export async function changeSquare(userId: string, challengeId: string, place: number, from: string | null, change: SquareChange, db: Db = prisma) {
  const { count } = await db.challengeSquare.updateMany({
    where: { challengeId, place, readId: from, keptEmpty: false, challenge: { userId } },
    data: { readId: change.readId, keptEmpty: change.keptEmpty, passedOver: change.passedOver },
  });
  return count > 0;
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
      startedAt: true,
      startedAtPrecision: true,
      endedAt: true,
      endedAtPrecision: true,
      review: { select: { formatsRead: true } },
      userBook: { select: { id: true, coverUrl: true, ...DETAILS, book: { select: CATALOG_DETAILS } } },
    },
  });
}

// The authors of every book this reader has started, finished or given up on, one that is
// back in the TBR included.
export async function listKnownAuthors(userId: string, db: Db = prisma): Promise<string[]> {
  const rows = await db.userBook.findMany({
    where: { userId, OR: [{ status: { notIn: [ReadingStatus.TO_READ, ReadingStatus.WISHLIST] } }, { readThroughs: { some: {} } }] },
    select: { authors: true, book: { select: { authors: true } } },
  });
  return rows.flatMap(({ authors, book }) => (authors.length ? authors : book.authors));
}

export function listTbrBooks(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, status: ReadingStatus.TO_READ },
    select: {
      id: true,
      coverUrl: true,
      ...DETAILS,
      book: { select: CATALOG_DETAILS },
    },
  });
}
