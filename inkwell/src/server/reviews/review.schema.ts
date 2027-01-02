import { z } from "zod";
import type { Ratings } from "@/types/reviews.type";
import { RATING_MAX, SPICE_MAX } from "./review.rules";

const INVALID_REQUEST = "That rating couldn't be read. Reload the page and try again.";

const input = z.object({
  readId: z.uuid(),
  rating: z.int().min(1).max(RATING_MAX).nullable(),
  spice: z.int().min(0).max(SPICE_MAX).nullable(),
});

export function parseRatings(readId: unknown, rating: unknown, spice: unknown): { readId?: string; ratings?: Ratings; error?: string } {
  const { data } = input.safeParse({ readId, rating, spice });
  if (!data) return { error: INVALID_REQUEST };
  return { readId: data.readId, ratings: { rating: data.rating, spice: data.spice } };
}
