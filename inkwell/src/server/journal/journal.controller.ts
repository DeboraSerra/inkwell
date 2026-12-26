"use server";

// Server actions for the reading journal. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { TrackProgressResult } from "@/types/journal.type";
import * as journalService from "./journal.service";
import { parseProgress, parseReadToday } from "./progress.schema";

export async function trackProgress(userBookId: unknown, formData: FormData): Promise<TrackProgressResult> {
  const user = await requireUser();
  const { userBookId: id, entry, error } = parseProgress(userBookId, formData);
  if (!id || !entry) return { error };
  try {
    const percent = await journalService.trackProgress(user.id, id, entry);
    revalidatePath("/");
    revalidatePath(`/books/${id}`);
    if (entry.finished) revalidatePath("/books/shelves");
    return { percent };
  } catch (caught) {
    if (caught instanceof DomainError) return { error: caught.message };
    throw caught;
  }
}

export async function markReadToday(userBookId: unknown, today: unknown): Promise<{ error?: string }> {
  const user = await requireUser();
  const { userBookId: id, date, error } = parseReadToday(userBookId, today);
  if (!id || !date) return { error };
  try {
    await journalService.markRead(user.id, id, date);
    revalidatePath("/");
    revalidatePath(`/books/${id}`);
    return {};
  } catch (caught) {
    if (caught instanceof DomainError) return { error: caught.message };
    throw caught;
  }
}
