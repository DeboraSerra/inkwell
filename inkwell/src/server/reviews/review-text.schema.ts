import { z } from "zod";
import type { ReviewText, TextBlock } from "@/types/reviews.type";
import { HIGHLIGHTS, isBlank, TEXT_MAX, TOO_LONG, textLength } from "./review-text.rules";

const INVALID_REQUEST = "That review couldn't be read. Your text is still here: copy it, reload the page and try again.";

// Lists inside lists, which nobody writes that deep. It also keeps what's read from going
// deeper than that.
const DEPTH_MAX = 10;
const NODES_MAX = 5000;

// Exactly what the editor can write (RichTextEditor.tsx): anything else is refused, and
// attributes other than these are left out.
const mark = z.discriminatedUnion("type", [
  z.object({ type: z.enum(["bold", "italic", "underline", "strike"]) }),
  z.object({ type: z.literal("highlight"), attrs: z.object({ color: z.enum(HIGHLIGHTS).catch("yellow") }).default({ color: "yellow" }) }),
]);
const words = z.object({
  type: z.literal("text"),
  // Postgres can't store a null character, or half of one.
  text: z.string().min(1).transform((text) => text.replaceAll("\0", "\uFFFD").toWellFormed()),
  marks: z.array(mark).max(10).optional(),
});
const inline = z.array(z.discriminatedUnion("type", [words, z.object({ type: z.literal("hardBreak") })])).max(NODES_MAX).optional();
const paragraph = z.object({ type: z.literal("paragraph"), content: inline });
const heading = z.object({ type: z.literal("heading"), attrs: z.object({ level: z.literal(3) }), content: inline });

const blocks = (depth: number): z.ZodType<TextBlock[]> => {
  if (depth === DEPTH_MAX) return z.array(z.discriminatedUnion("type", [paragraph, heading])).max(NODES_MAX);
  const items = z.array(z.object({ type: z.literal("listItem"), content: blocks(depth + 1) })).max(NODES_MAX);
  const bullets = z.object({ type: z.literal("bulletList"), content: items });
  const numbers = z.object({
    type: z.literal("orderedList"),
    attrs: z.object({ start: z.int().min(0).max(99_999).catch(1) }).optional(),
    content: items,
  });
  return z.array(z.discriminatedUnion("type", [paragraph, heading, bullets, numbers])).max(NODES_MAX);
};
const document = z.object({ type: z.literal("doc"), content: blocks(0) });

// Null for a blank one, which is none.
export function parseReviewText(read: unknown, written: unknown): { readId?: string; text?: ReviewText | null; error?: string } {
  const readId = z.uuid().safeParse(read);
  const text = document.safeParse(written);
  if (!readId.success || !text.success) return { error: INVALID_REQUEST };
  if (textLength(text.data) > TEXT_MAX) return { error: TOO_LONG };
  return { readId: readId.data, text: isBlank(text.data) ? null : text.data };
}

// What's stored, or null for none.
export const readReviewText = (stored: unknown): ReviewText | null => document.safeParse(stored).data ?? null;
