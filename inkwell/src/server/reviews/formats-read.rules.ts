import { BookFormat } from "@/generated/prisma/enums";

// The formats a finished read was read in (11.2b2). Pure functions with no I/O. Every
// statistic of what was read asks `countedFormats`, so they all show the same numbers.

type Chosen = { formatsRead: BookFormat[] } | null;

// Always in the same order, each once.
export const inOrder = (formats: readonly BookFormat[]) => Object.values(BookFormat).filter((format) => formats.includes(format));

// What a read counts in: the formats it was read in, or those owned until the reader says.
export const countedFormats = (review: Chosen, owned: BookFormat[]) => (review?.formatsRead.length ? review.formatsRead : owned);

// What's known for sure: those chosen, or the only one owned. Empty when it could be any of
// several, or the book isn't owned.
export function knownFormats(review: Chosen, owned: BookFormat[]): BookFormat[] {
  if (review?.formatsRead.length) return inOrder(review.formatsRead);
  return owned.length === 1 ? owned : [];
}
