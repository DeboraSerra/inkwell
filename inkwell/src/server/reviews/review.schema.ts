import { z } from "zod";
import { BookFormat } from "@/generated/prisma/enums";
import type { ReviewAnswers } from "@/types/reviews.type";
import { inOrder } from "./formats-read.rules";
import { RATING_MAX, SPICE_MAX } from "./review.rules";

const INVALID_REQUEST = "That rating couldn't be read. Reload the page and try again.";

const input = z.object({
  readId: z.uuid(),
  rating: z.int().min(1).max(RATING_MAX).nullable(),
  spice: z.int().min(0).max(SPICE_MAX).nullable(),
  formatsRead: z.array(z.enum(BookFormat)).max(Object.keys(BookFormat).length),
});

export function parseRatings(readId: unknown, rating: unknown, spice: unknown, formatsRead: unknown): { readId?: string; answers?: ReviewAnswers; error?: string } {
  const { data } = input.safeParse({ readId, rating, spice, formatsRead });
  if (!data) return { error: INVALID_REQUEST };
  return { readId: data.readId, answers: { rating: data.rating, spice: data.spice, formatsRead: inOrder(data.formatsRead) } };
}
