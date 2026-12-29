import type { BingoShape } from "@/generated/prisma/enums";
import type { BingoShapePath } from "@/types/challenges.type";

const RAYS = 12;

// Rays around a disc, their tips on the edge of the 24 × 24 drawing.
const sun = Array.from({ length: RAYS * 2 }, (_, index) => {
  const angle = (index * Math.PI) / RAYS - Math.PI / 2;
  const radius = index % 2 ? 9 : 11;
  return `${(12 + radius * Math.cos(angle)).toFixed(2)} ${(12 + radius * Math.sin(angle)).toFixed(2)}`;
}).join("L");

// What marks a bingo card's filled squares (11g4), chosen by the user from drawings.
// `corner` is the width of an outline of the same color, which rounds its corners.
export const BINGO_SHAPES: Readonly<Record<BingoShape, BingoShapePath>> = {
  HEART: {
    path: "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",
    corner: 1,
  },
  STAR: {
    path: "M12 2L15.53 7.15L21.51 8.91L17.71 13.85L17.88 20.09L12 18L6.12 20.09L6.29 13.85L2.49 8.91L8.47 7.15Z",
    corner: 3,
  },
  FLOWER: {
    path: "M7 6.2a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12.52 10.21a5 5 0 1 0 10 0a5 5 0 1 0-10 0M10.41 16.69a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3.59 16.69a5 5 0 1 0 10 0a5 5 0 1 0-10 0M1.48 10.21a5 5 0 1 0 10 0a5 5 0 1 0-10 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
    corner: 0.5,
  },
  CAT: {
    path: "M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z",
    corner: 1,
  },
  SUN: { path: `M${sun}Z`, corner: 1.5 },
  APPLE: {
    path: "M18.237 22A15 15 0 0 0 22.5 12a6 6 0 0 0-10-5.4V3.2h-1v3.4A6 6 0 0 0 1.5 12a15.1 15.1 0 0 0 4.263 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 22",
    corner: 0.6,
  },
};
