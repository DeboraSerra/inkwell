import { LengthCategory } from "@/generated/prisma/enums";

// The pages of each length, both ends included: under 150 is a novella, under 250 short, up
// to 500 medium.
export const LENGTH_PAGES: Record<LengthCategory, { min: number; max?: number }> = {
  [LengthCategory.NOVELLA]: { min: 1, max: 149 },
  [LengthCategory.SHORT]: { min: 150, max: 249 },
  [LengthCategory.MEDIUM]: { min: 250, max: 500 },
  [LengthCategory.LONG]: { min: 501 },
};

export function lengthFromPages(pageCount: number | null): LengthCategory | null {
  if (!pageCount) return null;
  const inRange = ({ min, max }: { min: number; max?: number }) => pageCount >= min && (max === undefined || pageCount <= max);
  return Object.values(LengthCategory).find((length) => inRange(LENGTH_PAGES[length])) ?? null;
}
