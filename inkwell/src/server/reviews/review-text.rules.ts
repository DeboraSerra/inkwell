import type { WrittenNode } from "@/types/reviews.type";

// What the reader writes of a book, with its formatting (11.2c): the editor's own tree of
// nodes, never HTML. Pure functions with no I/O, shared with the page.

// The highlighter's colors, the usual one first. Each is a --highlight-<name> in globals.css.
export const HIGHLIGHTS = ["yellow", "orange", "pink", "green", "blue"] as const;

export const TEXT_MAX = 10_000;
export const TOO_LONG = `Use at most ${TEXT_MAX.toLocaleString("en")} characters.`;

// Only what's typed counts, not its formatting. By code points, so an emoji is one.
export const textLength = ({ text = "", content = [] }: WrittenNode): number =>
  [...text].length + content.reduce((sum, node) => sum + textLength(node), 0);

export const isBlank = ({ text = "", content = [] }: WrittenNode): boolean => !text.trim() && content.every(isBlank);
