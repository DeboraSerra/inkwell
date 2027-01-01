import type { NightScene } from "@/types/welcome.type";

// Measured on the pictures in public/assets/library, so they change together.
export const WIDE_NIGHT: NightScene = {
  shape: "/assets/library/sky.webp",
  sky: { left: 39.333, top: 18.067, width: 21.333, height: 37.533 },
  stars: [
    { left: 17, top: 34 },
    { left: 46, top: 13 },
    { left: 87, top: 48 },
  ],
  candles: [],
};

export const TALL_NIGHT: NightScene = {
  shape: "/assets/library/sky-tall.webp",
  sky: { left: 20.427, top: 8.057, width: 59.231, height: 31.951 },
  stars: [
    { left: 17, top: 34 },
    { left: 46, top: 13 },
    { left: 87, top: 53 },
  ],
  candles: [
    { left: 17.106, top: 39.31 },
    { left: 79.646, top: 40.412 },
    { left: 86.954, top: 38.563 },
  ],
};
