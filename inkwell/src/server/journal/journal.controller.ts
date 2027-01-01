"use server";

// Server actions for the reading journal. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { DomainError } from "@/server/errors";
import type { LoadLogBooksResult, LogDayResult, TrackProgressResult } from "@/types/journal.type";
import * as journalService from "./journal.service";
import { parseLogChanges, parseLogDay, parseProgress, parseReadToday } from "./progress.schema";

export async function trackProgress(userBookId: unknown, formData: FormData): Promise<TrackProgressResult> {
  const user = await requireUser();
  const { userBookId: id, entry, error } = parseProgress(userBookId, formData, readerDay(user));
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
  const { userBookId: id, date, error } = parseReadToday(userBookId, today, readerDay(user));
  if (!id || !date) return { error };
  try {
    await journalService.markReadToday(user.id, id, date);
    revalidatePath("/");
    revalidatePath(`/books/${id}`);
    return {};
  } catch (caught) {
    if (caught instanceof DomainError) return { error: caught.message };
    throw caught;
  }
}

// The books for a day of the streak log.
export async function loadLogBooks(day: unknown): Promise<LoadLogBooksResult> {
  const user = await requireUser();
  const { date, error } = parseLogDay(day, readerDay(user));
  if (!date) return { error };
  try {
    return { books: await journalService.listLogBooks(user.id, date) };
  } catch (caught) {
    if (caught instanceof DomainError) return { error: caught.message };
    throw caught;
  }
}

export async function saveLogDay(day: unknown, changes: unknown): Promise<LogDayResult> {
  const user = await requireUser();
  const { date, changes: parsed, error } = parseLogChanges(day, changes, readerDay(user));
  if (!date || !parsed) return { error };
  try {
    const { moved } = await journalService.saveLogDay(user.id, date, parsed);
    revalidatePath("/");
    for (const id of [...parsed.added, ...parsed.removed]) revalidatePath(`/books/${id}`);
    if (moved) revalidatePath("/books/shelves");
    return { moved };
  } catch (caught) {
    if (caught instanceof DomainError) return { error: caught.message };
    throw caught;
  }
}
