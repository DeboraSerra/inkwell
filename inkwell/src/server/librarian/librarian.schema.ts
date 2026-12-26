import { z } from "zod";

// More than any TBR should hold, but not an unlimited request.
const MAX_PICKED = 5000;

// The library ids of the books already picked in this visit.
export const pickedSchema = z.array(z.string().min(1).max(64)).max(MAX_PICKED);
