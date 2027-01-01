"use server";

// Server actions for the editions of a book in the library (F8).
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import { consumeRateLimit } from "@/server/rate-limit/rate-limit.service";
import type { EditionChange, EditionChoice, EditionPreviewResult, EditionResult, SaveEditionResult } from "@/types/library.type";
import { editionSchema, makeMainSchema, previewEditionSchema, saveEditionSchema, updateEditionSchema } from "./editions.schema";
import * as editionsService from "./editions.service";
import { finishAdd } from "./library.service";

const SHELVES_PATH = "/books/shelves";
const INVALID_REQUEST = "That request isn't valid.";

// Counts as a lookup, since it may call a provider.
export async function previewEdition(userBookId: string, edition: EditionChoice): Promise<EditionPreviewResult> {
  const user = await requireUser();
  const parsed = previewEditionSchema.safeParse({ userBookId, edition });
  if (!parsed.success) return { error: INVALID_REQUEST };
  try {
    await consumeRateLimit(user.id, "ISBN_LOOKUP");
    return { preview: await editionsService.previewEdition(user.id, parsed.data.userBookId, parsed.data.edition) };
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
}

// Returns the entry that has the edition now, which is another when a replacement was
// already in the library.
export async function saveEdition(userBookId: string, edition: EditionChoice, change: EditionChange): Promise<SaveEditionResult> {
  const user = await requireUser();
  const parsed = saveEditionSchema.safeParse({ userBookId, edition, change });
  if (!parsed.success) return { error: INVALID_REQUEST };
  try {
    await consumeRateLimit(user.id, "ISBN_LOOKUP");
    const saved = await editionsService.saveEdition(user.id, parsed.data.userBookId, parsed.data.edition, parsed.data.change);
    after(() => finishAdd(user.id, saved));
    revalidatePath(SHELVES_PATH);
    return { userBookId: saved.userBookId };
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
}

export async function makeMainEdition(userBookId: string, bookId: string, keepEdits: boolean): Promise<EditionResult> {
  const user = await requireUser();
  const parsed = makeMainSchema.safeParse({ userBookId, bookId, keepEdits });
  if (!parsed.success) return { error: INVALID_REQUEST };
  try {
    await editionsService.makeMainEdition(user.id, parsed.data.userBookId, parsed.data.bookId, parsed.data.keepEdits);
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
  revalidatePath(SHELVES_PATH);
  return {};
}

export async function updateEdition(
  userBookId: string,
  bookId: string,
  details: { formats: string[]; language: string | null },
): Promise<EditionResult> {
  const user = await requireUser();
  const parsed = updateEditionSchema.safeParse({ ...details, userBookId, bookId });
  if (!parsed.success) return { error: INVALID_REQUEST };
  const { formats, language } = parsed.data;
  try {
    await editionsService.updateEdition(user.id, parsed.data.userBookId, parsed.data.bookId, { formats, language });
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
  revalidatePath(SHELVES_PATH);
  return {};
}

export async function removeEdition(userBookId: string, bookId: string): Promise<EditionResult> {
  const user = await requireUser();
  const parsed = editionSchema.safeParse({ userBookId, bookId });
  if (!parsed.success) return { error: INVALID_REQUEST };
  try {
    await editionsService.removeEdition(user.id, parsed.data.userBookId, parsed.data.bookId);
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
  revalidatePath(SHELVES_PATH);
  return {};
}
