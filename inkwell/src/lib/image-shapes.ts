import type { ImageShape } from "@/types/journal.type";

// Instagram's sizes, in pixels.
export const SHAPE_SIZES: Record<ImageShape, { width: number; height: number }> = {
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

export const IMAGE_SHAPES: readonly { shape: ImageShape; label: string }[] = [
  { shape: "post", label: "Post (4:5)" },
  { shape: "story", label: "Story (9:16)" },
];
