import { BookFormat } from "@/generated/prisma/enums";
import { formatAudioLength } from "@/server/library/audio-length.rules";
import type { ReadLength } from "@/types/reviews.type";

// A rating is in half stars, from 1 to 10, and spice in whole peppers, from 0 for none.
export const RATING_MAX = 10;
export const SPICE_MAX = 5;

// How long the book was to read: the audiobook's length when it's the only format or the
// only length known, or else the pages.
export function reviewLength({ formats, pageCount, audioMinutes }: ReadLength): string | null {
  const isHeard = formats.length === 1 && formats[0] === BookFormat.AUDIO;
  if (audioMinutes && (isHeard || !pageCount)) return formatAudioLength(audioMinutes);
  if (!pageCount) return null;
  return pageCount === 1 ? "1 page" : `${pageCount} pages`;
}
