import "server-only";
import { ReadOutcome } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// Whether a read is this reader's and was given up on, so it has a grave.
export async function hasGrave(userId: string, readId: string, db: Db = prisma) {
  return (await db.readThrough.count({ where: { id: readId, userBook: { userId }, outcome: ReadOutcome.DNF } })) > 0;
}

// The caller must have checked that the read is this reader's.
export function saveEpitaph(readThroughId: string, text: string, db: Db = prisma) {
  return db.epitaph.upsert({ where: { readThroughId }, create: { readThroughId, text }, update: { text } });
}

export function removeEpitaph(userId: string, readThroughId: string, db: Db = prisma) {
  return db.epitaph.deleteMany({ where: { readThroughId, readThrough: { userBook: { userId } } } });
}
