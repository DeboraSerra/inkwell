import "server-only";
import { ReadingStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// The reader's own share token, or null while their wishlist is private.
export async function findShareToken(userId: string, db: Db = prisma) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { wishlistToken: true } });
  return user?.wishlistToken ?? null;
}

export async function setShareToken(userId: string, token: string | null, db: Db = prisma) {
  await db.user.update({ where: { id: userId }, data: { wishlistToken: token }, select: { id: true } });
}

// Whose wishlist a link opens: the id, and the name and email the page is
// titled with (only the email's part before the "@" is ever shown).
export function findUserByShareToken(token: string, db: Db = prisma) {
  return db.user.findUnique({ where: { wishlistToken: token }, select: { id: true, name: true, email: true } });
}

// This reader's wishlist, hearted books first and then newest, with only what the public page shows.
// Private books (personal documents) are never listed.
export function listWishlist(userId: string, limit: number, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, status: ReadingStatus.WISHLIST, book: { ownerId: null } },
    select: {
      id: true,
      hearted: true,
      authors: true,
      coverUrl: true,
      book: { select: { title: true, authors: true, coverUrl: true } },
    },
    orderBy: [{ hearted: "desc" }, { addedAt: "desc" }, { id: "asc" }],
    take: limit,
  });
}
