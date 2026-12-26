"use server";

// Server actions for the Librarian. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { PickBookResult } from "@/types/librarian.type";
import { pickedSchema } from "./librarian.schema";
import * as librarianService from "./librarian.service";

export async function pickAnyBook(picked: unknown): Promise<PickBookResult> {
  const user = await requireUser();
  const parsed = pickedSchema.safeParse(picked);
  if (!parsed.success) return { error: "That request isn't valid." };
  try {
    return await librarianService.pickAnyBook(user.id, parsed.data);
  } catch (error) {
    // Removed from the library just as it was picked.
    if (error instanceof DomainError) return { error: "That book is gone from your library. Pick again." };
    throw error;
  }
}
