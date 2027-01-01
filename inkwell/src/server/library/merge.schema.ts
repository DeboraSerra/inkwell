// Validates merging two books by hand (F19). Kept out of the controller because everything
// exported from a "use server" file becomes a public endpoint.
import { z } from "zod";
import { MERGE_DETAILS } from "./merge-choice.rules";

const id = z.string().min(1).max(64);
const side = z.enum(["this", "other"]);

export const mergePreviewSchema = z.object({ userBookId: id, otherId: id });
export const mergeSchema = mergePreviewSchema.extend({
  choices: z.object({ main: side, details: z.record(z.enum(MERGE_DETAILS), side) }),
});
