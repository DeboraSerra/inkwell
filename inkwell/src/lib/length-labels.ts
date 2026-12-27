import { LengthCategory } from "@/generated/prisma/enums";

export const LENGTH_LABELS: Record<LengthCategory, string> = {
  [LengthCategory.NOVELLA]: "Novella",
  [LengthCategory.SHORT]: "Short",
  [LengthCategory.MEDIUM]: "Medium",
  [LengthCategory.LONG]: "Long",
};
