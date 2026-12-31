"use server";

// Server actions for merging two books of the library by hand (F19).
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { EditionResult, MergeChoices, MergePreviewResult } from "@/types/library.type";
import { mergePreviewSchema, mergeSchema } from "./merge.schema";
import * as mergeService from "./merge.service";

const INVALID_REQUEST = "That request isn't valid.";

export async function previewMerge(userBookId: string, otherId: string): Promise<MergePreviewResult> {
  const user = await requireUser();
  const parsed = mergePreviewSchema.safeParse({ userBookId, otherId });
  if (!parsed.success) return { error: INVALID_REQUEST };
  try {
    return { preview: await mergeService.previewMerge(user.id, parsed.data.userBookId, parsed.data.otherId) };
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
}

export async function mergeBooks(userBookId: string, otherId: string, choices: MergeChoices): Promise<EditionResult> {
  const user = await requireUser();
  const parsed = mergeSchema.safeParse({ userBookId, otherId, choices });
  if (!parsed.success) return { error: INVALID_REQUEST };
  try {
    await mergeService.mergeBooks(user.id, parsed.data.userBookId, parsed.data.otherId, parsed.data.choices);
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
  revalidatePath("/books/shelves");
  return {};
}
