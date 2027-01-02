import "server-only";
import { prisma } from "@/server/db";
import type { ProfileChanges, UserProfile } from "@/types/auth.type";
import type { Db } from "@/types/server.type";

export function upsertUser({ id, email, name, photoUrl, birthDate }: UserProfile, db: Db = prisma) {
  return db.user.upsert({
    where: { id },
    create: { id, email, name, photoUrl, birthDate },
    update: { email },
  });
}

// Google's latest photo, unless the reader has changed or removed theirs.
export function refreshPhoto(id: string, photoUrl: string, db: Db = prisma) {
  return db.user.updateMany({ where: { id, photoEdited: false }, data: { photoUrl } });
}

export function setTimeZone(id: string, timeZone: string, db: Db = prisma) {
  return db.user.update({ where: { id }, data: { timeZone } });
}

export function updateProfile(id: string, data: ProfileChanges & { photoEdited?: boolean }, db: Db = prisma) {
  return db.user.update({ where: { id }, data });
}

export function setHiddenSections(id: string, hiddenSections: string[], db: Db = prisma) {
  return db.user.update({ where: { id }, data: { hiddenSections } });
}

export function setHiddenJournalSections(id: string, hiddenJournalSections: string[], db: Db = prisma) {
  return db.user.update({ where: { id }, data: { hiddenJournalSections } });
}

export function findUserById(id: string, db: Db = prisma) {
  return db.user.findUnique({ where: { id } });
}
