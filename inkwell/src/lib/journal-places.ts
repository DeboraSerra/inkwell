import type { JournalPlace } from "@/types/welcome.type";

// Cut out of the drawing at these places, so they change with the pictures.
// `outline` is the journal's own in its picture, which also has its shadow.
// On the window seat.
export const WIDE_JOURNAL: JournalPlace = {
  src: "/assets/library/journal.webp", width: 340, height: 150, left: 47.5, top: 61.667, share: 14.167,
  outline: "24.71% 24.00%, 63.53% 24.00%, 63.53% 23.33%, 66.76% 23.33%, 74.71% 24.00%, 76.18% 28.00%, 77.35% 33.33%, 77.94% 36.00%, 77.94% 40.00%, 76.47% 40.00%, 76.47% 58.67%, 77.94% 61.33%, 77.94% 64.67%, 42.06% 64.67%, 42.06% 85.33%, 39.41% 85.33%, 39.41% 64.67%, 24.71% 64.67%",
  foot: { left: 84 / 340, right: 265 / 340, bottom: 96 / 150, thick: 42 / 150, tilt: 86, turn: 0 },
};

// On the windowsill, between the candles.
export const TALL_JOURNAL: JournalPlace = {
  src: "/assets/library/journal-sill.webp", width: 420, height: 185, left: 31.197, top: 38.112, share: 35.897,
  outline: "5.95% 27.03%, 6.67% 24.86%, 8.10% 23.78%, 8.81% 22.70%, 30.71% 21.62%, 31.19% 20.54%, 36.43% 20.54%, 79.29% 21.62%, 82.62% 21.62%, 82.86% 22.70%, 89.76% 23.24%, 89.76% 28.11%, 87.62% 28.65%, 87.62% 52.97%, 89.76% 53.51%, 89.76% 59.19%, 56.90% 59.19%, 56.90% 87.03%, 53.81% 87.03%, 53.81% 59.19%, 8.81% 59.19%, 5.95% 58.38%",
  foot: { left: 135 / 420, right: 377 / 420, bottom: 108 / 185, thick: 66 / 185, tilt: 89, turn: -19 },
};
