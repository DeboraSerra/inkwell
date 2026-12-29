import { z } from "zod";

export const matrixChoiceInput = z.object({
  year: z.number().int().min(1).max(9999),
  likedReadId: z.uuid(),
  otherReadId: z.uuid(),
});
