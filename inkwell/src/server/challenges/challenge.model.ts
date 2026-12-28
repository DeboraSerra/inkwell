import "server-only";
import { type ChallengeKind, ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { StoredSquare } from "@/types/challenges.type";
import type { Db, Tx } from "@/types/server.type";

// Every query is of one reader's challenges only.

const CARD = {
  id: true,
  year: true,
  kind: true,
  squares: { select: { place: true, asks: true, readId: true, keptEmpty: true }, orderBy: { place: "asc" } },
} as const;

export function listChallenges(userId: string, year: number, db: Db = prisma) {
  return db.challenge.findMany({ where: { userId, year }, select: CARD, orderBy: { kind: "asc" } });
}

export function findChallenge(userId: string, id: string, db: Db = prisma) {
  return db.challenge.findFirst({ where: { id, userId }, select: CARD });
}

// Holds a challenge until the transaction ends, so two presses can't put one read
// in two of its squares.
export function lockChallenge(userId: string, id: string, tx: Tx) {
  return tx.$queryRaw`SELECT 1 FROM "Challenge" WHERE "id" = ${id} AND "userId" = ${userId} FOR UPDATE`;
}

// Null when the year already has one of that kind.
export async function createChallenge(
  userId: string,
  challenge: { year: number; kind: ChallengeKind },
  squares: Pick<StoredSquare, "place" | "asks">[],
  tx: Tx,
) {
  const [created] = await tx.challenge.createManyAndReturn({
    data: [{ year: challenge.year, kind: challenge.kind, userId }],
    skipDuplicates: true,
    select: { id: true },
  });
  if (!created) return null;
  await tx.challengeSquare.createMany({ data: squares.map(({ place, asks }) => ({ challengeId: created.id, place, asks })) });
  return created;
}

// The caller must have checked that the read is the reader's.
export function updateSquare(
  userId: string,
  challengeId: string,
  place: number,
  { readId, keptEmpty }: Pick<StoredSquare, "readId" | "keptEmpty">,
  tx: Tx,
) {
  return tx.challengeSquare.updateMany({ where: { challengeId, place, challenge: { userId } }, data: { readId, keptEmpty } });
}

// The finished reads that can fill squares, in the order they were finished.
export function listFinishedReads(userId: string, from: Date, to: Date, db: Db = prisma) {
  return db.readThrough.findMany({
    where: { userBook: { userId }, outcome: ReadOutcome.FINISHED, endedAt: { gte: from, lte: to } },
    orderBy: [{ endedAt: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, userBook: { select: { book: { select: { title: true } } } } },
  });
}
