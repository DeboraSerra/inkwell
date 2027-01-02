"use server";

// Server action for the reviews. Everything exported here is a public endpoint, so it
// authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { SaveReviewResult } from "@/types/reviews.type";
import { parseReviewText } from "./review-text.schema";
import { parseRatings } from "./review.schema";
import * as reviewsService from "./reviews.service";

const refreshJournal = () => revalidatePath("/journal/[year]/[[...page]]", "page");

// Null for a rating not given, or taken back, and no formats while it isn't known.
export async function saveRatings(read: unknown, rating: unknown, spice: unknown, formatsRead: unknown): Promise<SaveReviewResult> {
  const user = await requireUser();
  const { readId, answers, error } = parseRatings(read, rating, spice, formatsRead);
  if (!readId || !answers) return { error };
  try {
    await reviewsService.saveRatings(user.id, readId, answers);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  // The dashboard counts the formats read.
  revalidatePath("/");
  refreshJournal();
  return {};
}

// A blank text takes the review's away.
export async function saveReviewText(read: unknown, written: unknown): Promise<SaveReviewResult> {
  const user = await requireUser();
  const { readId, text, error } = parseReviewText(read, written);
  if (!readId || text === undefined) return { error };
  try {
    await reviewsService.saveText(user.id, readId, text);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  refreshJournal();
  return {};
}
