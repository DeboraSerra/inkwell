import type { CustomFormatInfo } from "@/types/challenges.type";

// How a challenge the reader writes can be drawn (F26). The alphabet's squares only have
// room for a letter, so it isn't one.
export const CUSTOM_FORMATS: readonly CustomFormatInfo[] = [
  { format: "CHECKLIST", name: "Checklist" },
  { format: "PHOTOS", name: "Photos" },
  { format: "STAMPS", name: "Passport stamps" },
  { format: "TAGS", name: "Name tags" },
  { format: "BINGO", name: "Bingo card" },
];
