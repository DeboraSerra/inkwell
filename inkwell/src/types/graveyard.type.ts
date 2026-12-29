import type { DatePrecision } from "@/generated/prisma/enums";

// The dates of a read given up on, as stored.
export type GraveDates = {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  endedAt: Date | null;
  endedAtPrecision: DatePrecision;
};

// A read given up on, in the graveyard (11j). `percent` is how far it got, when it's known,
// and `dates` null when neither is.
export type Grave = { id: string; bookId: string; title: string; dates: string | null; percent: number | null };
