import { z } from "zod";
import { SETTINGS } from "./sections.rules";

export const sectionShownSchema = z.object({ section: z.enum(SETTINGS), isShown: z.boolean() });
