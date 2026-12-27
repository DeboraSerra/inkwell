import type { BookFormat, TbrReason } from "@/generated/prisma/enums";

// A change to what's on the TBR, as TbrEvent stores it. No formats means the
// book isn't on it.
export type TbrChange = { formatsBefore: BookFormat[]; formatsAfter: BookFormat[]; reason: TbrReason };

// What a change adds to the TBR's number of books (1), takes away (-1) or leaves
// (0): in all, and in each format.
export type TbrEffect = Record<"ALL" | BookFormat, -1 | 0 | 1>;
