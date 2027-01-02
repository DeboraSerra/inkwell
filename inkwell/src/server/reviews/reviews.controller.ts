"use server";

// Server action for the reviews. Everything exported here is a public endpoint, so it
// authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { SaveRatingsResult } from "@/types/reviews.type";
import { parseRatings } from "./review.schema";
import * as reviewsService from "./reviews.service";

// Null for a rating not given, or taken back.
export async function saveRatings(read: unknown, rating: unknown, spice: unknown): Promise<SaveRatingsResult> {
  const user = await requireUser();
  const { readId, ratings, error } = parseRatings(read, rating, spice);
  if (!readId || !ratings) return { error };
  try {
    await reviewsService.saveRatings(user.id, readId, ratings);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  revalidatePath("/journal/[year]/[[...page]]", "page");
  return {};
}
