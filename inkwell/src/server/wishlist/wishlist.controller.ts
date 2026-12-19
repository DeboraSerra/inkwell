"use server";

// Server actions for the public wishlist link (8.2f). Everything exported here
// is a public endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import { wishlistShareSchema } from "./wishlist.schema";
import * as wishlistService from "./wishlist.service";
import type { WishlistShareResult } from "@/types/wishlist.type";

export async function setWishlistPublic(makePublic: unknown): Promise<WishlistShareResult> {
  const user = await requireUser();
  const parsed = wishlistShareSchema.safeParse({ makePublic });
  if (!parsed.success) return { error: "That request isn't valid." };
  try {
    const token = await wishlistService.setWishlistPublic(user.id, parsed.data.makePublic);
    revalidatePath("/books/shelves");
    revalidatePath("/settings");
    return { token };
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
}
