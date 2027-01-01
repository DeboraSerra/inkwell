import { BookFormat } from "@/generated/prisma/enums";
import type { LengthChoice, Mood } from "@/types/librarian.type";
import { z } from "zod";
import { LENGTHS, MAX_DICE_BOOKS, MOODS, SERIES_CHOICES } from "./librarian.rules";

// More than any TBR should hold, but not an unlimited request.
const MAX_PICKED = 5000;

// The library ids of the books already picked in this visit.
export const pickedSchema = z.array(z.string().min(1).max(64)).max(MAX_PICKED);

// Whether the books that fill an empty square of a challenge come first (F37).
export const forChallengesSchema = z.boolean();

const topicName = z.string().min(1).max(100).optional();

export const answersSchema = z.strictObject({
  mood: z.enum(Object.keys(MOODS) as Mood[]).optional(),
  genre: topicName,
  trope: topicName,
  length: z.enum(Object.keys(LENGTHS) as LengthChoice[]).optional(),
  format: z.enum(BookFormat).optional(),
  series: z.enum(SERIES_CHOICES).optional(),
});

// The library ids of the books on the die, one per number.
export const rollSchema = z
  .array(z.string().min(1).max(64))
  .min(2)
  .max(MAX_DICE_BOOKS)
  .refine((bookIds) => new Set(bookIds).size === bookIds.length);
