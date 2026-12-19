// Validates the "Edit reads" dialog on a book's page: every read's dates,
// sent as read1Id, read1StartedYear, read1EndedMonth and so on. A set with no
// id is a read the reader added with +; read1Delete deletes that read. Kept out of
// the controller because everything exported from a "use server" file becomes
// a public endpoint.
import { z } from "zod";
import { isAfter, parsePartialDate } from "./partial-date.rules";
import type { ReadEdit } from "@/types/library.type";

// More than any book will have; the service only changes this book's reads.
const MAX_READS = 50;
const PARTS = ["Id", "Delete", "StartedDay", "StartedMonth", "StartedYear", "EndedDay", "EndedMonth", "EndedYear"] as const;

const userBookId = z.string().min(1).max(64);
const readFields = z.record(z.string().max(40), z.string().max(64));

function readDateValues(formData: FormData) {
  const values: Record<string, string> = {};
  for (let index = 1; index <= MAX_READS; index++) {
    for (const part of PARTS) {
      const value = formData.get(`read${index}${part}`);
      if (typeof value === "string" && value) values[`read${index}${part}`] = value;
    }
  }
  return values;
}

// Every read sent, with its dates; a date left blank clears it. An added read
// left empty is skipped, so pressing + by mistake adds nothing. The first
// invalid date is the error, named by the read's place in the list.
export function parseReadEdits(
  id: unknown,
  formData: FormData,
): { userBookId?: string; reads?: ReadEdit[]; error?: string } {
  const book = userBookId.safeParse(id);
  const fields = readFields.safeParse(readDateValues(formData));
  if (!book.success || !fields.success) return { error: "That request isn't valid." };
  const text = fields.data;
  const reads: ReadEdit[] = [];
  for (let index = 1; index <= MAX_READS; index++) {
    const field = (part: string) => text[`read${index}${part}`];
    const readId = field("Id");
    // A deleted read's dates don't matter, so they aren't checked.
    if (readId && field("Delete")) {
      reads.push({ id: readId, dates: {}, remove: true });
      continue;
    }
    const typed = PARTS.some((part) => part !== "Id" && part !== "Delete" && field(part));
    if (!readId && !typed) continue;
    const label = (which: string) => `Read ${index}, ${which}`;
    const started = parsePartialDate(label("start date"), {
      day: field("StartedDay"),
      month: field("StartedMonth"),
      year: field("StartedYear"),
    });
    if (started.error) return { error: started.error };
    const ended = parsePartialDate(label("end date"), {
      day: field("EndedDay"),
      month: field("EndedMonth"),
      year: field("EndedYear"),
    });
    if (ended.error) return { error: ended.error };
    if (started.value && ended.value && isAfter(started.value, ended.value)) {
      return { error: `Read ${index}: the start date can't be after the end date.` };
    }
    reads.push({ ...(readId && { id: readId }), dates: { started: started.value, ended: ended.value } });
  }
  return { userBookId: book.data, reads };
}
