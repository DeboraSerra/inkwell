import { z } from "zod";
import { SECTIONS } from "./sections.rules";

export const sectionShownSchema = z.object({ section: z.enum(SECTIONS), isShown: z.boolean() });
