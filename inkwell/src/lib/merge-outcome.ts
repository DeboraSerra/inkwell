import type { BookFormat, ReadingStatus } from "@/generated/prisma/enums";
import { LIST_NAMES } from "@/server/library/status.rules";
import { FORMAT_LABELS } from "./formats";

const plural = (count: number, one: string) => (count === 1 ? `1 ${one}` : `${count} ${one}s`);

// What a book is once another edition or book is part of it, for the dialogs that ask first.
export function keptSentence({ status, formats, reads }: { status: ReadingStatus; formats: BookFormat[]; reads: number }) {
  const owned = formats.map((format) => FORMAT_LABELS[format].title).join(", ") || "not owned";
  return `On ${LIST_NAMES[status]}, ${owned}, with ${plural(reads, "read")}.`;
}

export const repeatedSentence = (count: number) =>
  count > 0 ? ` ${plural(count, "read")} ended on the same day in both; you can delete one in “Edit read dates”.` : "";
