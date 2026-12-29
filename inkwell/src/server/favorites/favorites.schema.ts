import { z } from "zod";

export const monthPickInput = z.object({
  year: z.number().int().min(1).max(9999),
  month: z.number().int().min(1).max(12),
  readId: z.uuid(),
});
