import { z } from "zod";
import type { Epitaph } from "@/types/graveyard.type";
import { EPITAPH_MAX, epitaphLine } from "./graveyard.rules";

const TOO_LONG = `Use at most ${EPITAPH_MAX} characters.`;
const INVALID_REQUEST = "That epitaph couldn't be read. Reload the page and try again.";

const readInput = z.uuid();
// Far above the limit, so what's refused here isn't something typed.
const textInput = z.string().max(2000);

// An epitaph, on one line. A blank one is none.
export function parseEpitaph(readId: unknown, text: unknown): { epitaph?: Epitaph; error?: string } {
  const parsedRead = readInput.safeParse(readId);
  const parsedText = textInput.safeParse(text);
  if (!parsedRead.success || !parsedText.success) return { error: INVALID_REQUEST };
  const line = epitaphLine(parsedText.data);
  if (line.length > EPITAPH_MAX) return { error: TOO_LONG };
  return { epitaph: { readId: parsedRead.data, text: line || null } };
}
