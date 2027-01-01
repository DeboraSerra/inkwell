import { DatePrecision } from "@/generated/prisma/enums";
import type { PartialDate } from "@/types/dates.type";

// The earliest known date is when the book became the reader's, so a later
// date (another format bought since) never replaces an earlier one.
export const isEarlierAcquired = (current: Date | null, candidate?: PartialDate) =>
  candidate !== undefined && (current === null || candidate.date.getTime() < current.getTime());

export const acquiredOf = (book: { acquiredAt: Date | null; acquiredAtPrecision: DatePrecision }): PartialDate | undefined =>
  book.acquiredAt ? { date: book.acquiredAt, precision: book.acquiredAtPrecision } : undefined;

export const acquiredFields = (acquired?: PartialDate) => ({
  acquiredAt: acquired?.date ?? null,
  acquiredAtPrecision: acquired?.precision ?? DatePrecision.DAY,
});
