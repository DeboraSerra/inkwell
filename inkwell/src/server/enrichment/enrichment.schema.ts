import { z } from "zod";
import { LengthCategory } from "@/generated/prisma/enums";

// The model's reply. Structured output already constrains it, but it's
// checked again before anything is written: the reply is untrusted.
export const enrichmentReplySchema = z.object({
  genres: z.array(z.string()).max(50),
  tropes: z.array(z.string()).max(50),
  tags: z.array(z.string()).min(1).max(50),
  lengthCategory: z.enum(LengthCategory).optional(),
  // Any but one of ours, "und" included, is dropped (cleanLanguage).
  language: z.string().max(20).optional(),
});

// A reader's request to enrich books in their library (8.2e, 8.2l): the ids
// of their library entries, checked against their library by the service.
export const enrichBookSchema = z.object({ userBookId: z.string().min(1).max(64) });
export const enrichBooksSchema = z.object({ userBookIds: z.array(z.string().min(1).max(64)).min(1).max(200) });
