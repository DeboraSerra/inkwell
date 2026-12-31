import type { JournalPlace } from "@/types/welcome.type";

// Cut out of the drawing at these places, so they change with the pictures.
// On the window seat.
export const WIDE_JOURNAL: JournalPlace = { src: "/assets/library/journal.webp", width: 340, height: 150, left: 47.5, top: 61.667, share: 14.167 };

// On the windowsill, between the candles.
export const TALL_JOURNAL: JournalPlace = { src: "/assets/library/journal-sill.webp", width: 420, height: 185, left: 31.197, top: 38.112, share: 35.897 };
