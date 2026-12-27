import "server-only";
import { randomBytes } from "node:crypto";
import { NotFoundError } from "@/server/errors";
import { consumeRateLimit } from "@/server/rate-limit/rate-limit.service";
import * as wishlistModel from "./wishlist.model";
import { isShareToken, ownerDisplayName, SHARE_TOKEN_BYTES } from "./wishlist.rules";
import type { PublicWishlist } from "@/types/wishlist.type";

// More than anyone keeps on a wishlist; the page shows no pages.
const MAX_PUBLIC_BOOKS = 500;

export function getWishlistShare(userId: string) {
  return wishlistModel.findShareToken(userId);
}

// Turning sharing on keeps the link there is, or makes one; turning it off
// forgets it, so the old link stops working and the next one is new.
export async function setWishlistPublic(userId: string, makePublic: boolean) {
  if (!makePublic) {
    await wishlistModel.setShareToken(userId, null);
    return null;
  }
  const existing = await wishlistModel.findShareToken(userId);
  if (existing) return existing;
  const token = randomBytes(SHARE_TOKEN_BYTES).toString("base64url");
  await wishlistModel.setShareToken(userId, token);
  return token;
}

// The wishlist a link opens, for anyone who has it: whose it is, and each
// book's cover, title and authors, the reader's own over the catalog's. A wrong
// or revoked token is not found. Views are counted against the owner, so a link
// can't be scraped fast.
export async function getPublicWishlist(token: string): Promise<PublicWishlist> {
  if (!isShareToken(token)) throw new NotFoundError("Wishlist not found");
  const owner = await wishlistModel.findUserByShareToken(token);
  if (!owner) throw new NotFoundError("Wishlist not found");
  await consumeRateLimit(owner.id, "WISHLIST_VIEW");
  const rows = await wishlistModel.listWishlist(owner.id, MAX_PUBLIC_BOOKS);
  const books = rows.map(({ id, hearted, authors, coverUrl, book }) => ({
    id,
    hearted,
    title: book.title,
    authors: authors.length ? authors : book.authors,
    coverUrl: coverUrl ?? book.coverUrl,
  }));
  return { owner: ownerDisplayName(owner.name, owner.email), books };
}
