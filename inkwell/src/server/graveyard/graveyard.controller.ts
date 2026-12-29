"use server";

// Server action for the graveyard's epitaphs. Everything exported here is a public
// endpoint, so it authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { SaveEpitaphResult } from "@/types/graveyard.type";
import { parseEpitaph } from "./graveyard.schema";
import * as graveyardService from "./graveyard.service";

// A blank text removes it.
export async function saveEpitaph(readId: unknown, text: unknown): Promise<SaveEpitaphResult> {
  const user = await requireUser();
  const { epitaph, error } = parseEpitaph(readId, text);
  if (!epitaph) return { error };
  try {
    await graveyardService.saveEpitaph(user.id, epitaph);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  revalidatePath("/journal/[year]/[[...page]]", "page");
  return {};
}
