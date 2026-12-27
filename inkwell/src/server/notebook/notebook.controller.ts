"use server";

// Server actions for the journal's notebooks. Everything exported here is a
// public endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { SaveCoverResult } from "@/types/journal.type";
import { parseCover } from "./notebook.schema";
import * as notebookService from "./notebook.service";

export async function saveCover(year: unknown, message: unknown): Promise<SaveCoverResult> {
  const user = await requireUser();
  const { cover, error } = parseCover(year, message);
  if (!cover) return { error };
  try {
    await notebookService.saveCover(user.id, cover);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  revalidatePath(`/journal/${cover.year}`);
  return {};
}
