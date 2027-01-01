import { z } from "zod";
import type { NotebookCover } from "@/types/journal.type";
import { COVER_MESSAGE_MAX, DEFAULT_COVER_MESSAGE, SWITCHED_SLUGS } from "./notebook.rules";

const TOO_LONG = `Use at most ${COVER_MESSAGE_MAX} characters.`;
const INVALID_REQUEST = "That message couldn't be read. Reload the page and try again.";

const yearInput = z.number().int().min(1).max(9999);
// Far above the limit, so what's refused here isn't something typed.
const messageInput = z.string().max(2000);

export const journalSectionSchema = z.object({ slug: z.enum(SWITCHED_SLUGS), isShown: z.boolean() });

// A cover's message, on one line. Blank, or the ready-made one, is stored as none.
export function parseCover(year: unknown, message: unknown): { cover?: NotebookCover; error?: string } {
  const parsedYear = yearInput.safeParse(year);
  const parsedMessage = messageInput.safeParse(message);
  if (!parsedYear.success || !parsedMessage.success) return { error: INVALID_REQUEST };
  const text = parsedMessage.data.replaceAll(/\s+/g, " ").trim();
  if (text.length > COVER_MESSAGE_MAX) return { error: TOO_LONG };
  return { cover: { year: parsedYear.data, message: text && text !== DEFAULT_COVER_MESSAGE ? text : null } };
}
